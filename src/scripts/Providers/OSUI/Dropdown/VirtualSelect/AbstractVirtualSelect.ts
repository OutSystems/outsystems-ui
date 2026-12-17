// eslint-disable-next-line @typescript-eslint/no-unused-vars
namespace Providers.OSUI.Dropdown.VirtualSelect {
	export abstract class AbstractVirtualSelect<C extends Dropdown.VirtualSelect.AbstractVirtualSelectConfig>
		extends OSFramework.OSUI.Patterns.Dropdown.AbstractDropdown<VirtualSelect, C>
		implements IVirtualSelect
	{
		// Store the onClick event
		private _eventOnClick: OSFramework.OSUI.GlobalCallbacks.Generic;
		// Store the onKeyDown event
		private _eventOnKeyDown: OSFramework.OSUI.GlobalCallbacks.Generic;
		// Store the onMouseDown event
		private _eventOnMouseDown: OSFramework.OSUI.GlobalCallbacks.Generic;
		// Store the onOrientationChange event
		private _eventOnOrientationChange: OSFramework.OSUI.GlobalCallbacks.Generic;
		// Store the onResize event
		private _eventOnWindowResize: OSFramework.OSUI.GlobalCallbacks.Generic;
		// Store a flag to know if a custom zIndex was set through the extensibility configs
		private _hasCustomZindex = false;
		// Store a Flag property to know if the last user interaction was made by keyboard, in order to show the focus ring
		private _isKeyboardInteraction = false;
		// Dropdown callback events
		private _onMouseUpEvent: OSFramework.OSUI.GlobalCallbacks.Generic;
		private _onSelectedOptionEvent: OSFramework.OSUI.GlobalCallbacks.Generic;
		private _platformEventSelectedOptCallback: OSFramework.OSUI.Patterns.Dropdown.Callbacks.OSOnSelectEvent;

		// Store a reference of available provider methods
		protected virtualselectConfigs: VirtualSelectMethods;
		// Store the provider options
		protected virtualselectOpts: VirtualSelectOpts;

		constructor(uniqueId: string, configs: C) {
			super(uniqueId, configs);
		}

		// Add error message container with a given text
		private _addErrorMessage(text: string): void {
			const errorMessageElement = OSFramework.OSUI.Helper.Dom.ClassSelector(
				this.selfElement.parentElement,
				Enum.CssClass.ErrorMessage
			);

			// Check if the element already exist!
			if (errorMessageElement === undefined) {
				// Create the wrapper container
				const textContainer = document.createElement(OSFramework.OSUI.GlobalEnum.HTMLElement.Div);
				textContainer.classList.add(Enum.CssClass.ErrorMessage);
				textContainer.innerHTML = text;

				this.selfElement.parentElement.appendChild(textContainer);
			} else {
				errorMessageElement.innerHTML = text;
			}
		}

		// Manage the disable status of the pattern
		private _manageDisableStatus(): void {
			if (this.configs.IsDisabled) {
				this.provider.$ele.disable();
			} else {
				this.provider.$ele.enable();
			}
		}

		// Set the keyboard interaction when the click is not made by a pointer (e.g. screen reader activation, detail 0)
		private _onClick(event: MouseEvent): void {
			if (event.detail === 0) {
				this._setKeyboardInteraction(true);
			}
		}

		// Set the keyboard interaction when a navigation key is pressed, typing at the search input does not count
		private _onKeyDown(event: KeyboardEvent): void {
			const isTextInput = event.target instanceof HTMLInputElement;

			if (
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.Tab ||
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.ArrowUp ||
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.ArrowDown ||
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.PageUp ||
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.PageDown ||
				event.key === OSFramework.OSUI.GlobalEnum.Keycodes.Enter ||
				(event.key === OSFramework.OSUI.GlobalEnum.Keycodes.Space && isTextInput === false)
			) {
				this._setKeyboardInteraction(true);
			}
		}

		// Unset the keyboard interaction when a pointer (mouse or touch) is used
		private _onMouseDown(): void {
			this._setKeyboardInteraction(false);
		}

		// Prevent the default behaviour of the event
		private _onMouseUp(event: MouseEvent) {
			event.preventDefault();
		}

		// Close the dropdown when a orientation change occurs
		private _onOrientationChange() {
			this.close();
		}

		// Get the selected options and pass them into callBack
		private _onSelectedOption() {
			// Trigger platform's SelectedOptionCallbackEvent client Action
			this.triggerPlatformEventCallback(this._platformEventSelectedOptCallback, this.getSelectedValues());
		}

		// Close the dropdown when a resize occurs
		private _onWindowResize() {
			this.close();
		}

		// Set the Dropdown properties
		private _setDropdownProps(): void {
			// Store the ElementId where the provider will create the Dropdown
			this.configs.ElementId = '#' + this.selfElement.id;

			if (OSFramework.OSUI.Helper.DeviceInfo.IsMobileDevice) {
				this.configs.PopupDropboxBreakpoint =
					(window.innerWidth > window.innerHeight ? window.innerWidth : window.innerHeight) + 'px';
			}
		}

		// Method to (un)set the keyboard interaction flag and the class that allows the focus ring to be visible
		private _setKeyboardInteraction(isKeyboard: boolean): void {
			this._isKeyboardInteraction = isKeyboard;

			// Balloon is rendered outside of the pattern context, the class must be added to its container
			if (this.provider?.$dropboxContainer) {
				if (this._isKeyboardInteraction) {
					OSFramework.OSUI.Helper.Dom.Styles.AddClass(
						this.provider.$dropboxContainer,
						Enum.CssClass.FocusVisible
					);
				} else {
					OSFramework.OSUI.Helper.Dom.Styles.RemoveClass(
						this.provider.$dropboxContainer,
						Enum.CssClass.FocusVisible
					);
				}
			}
		}

		// Set Pattern Events
		private _setUpEvents(): void {
			// Add the event that will get the selected options values
			this.selfElement.addEventListener(Enum.Events.Change, this._onSelectedOptionEvent);
			// Add the events that will manage the focus ring visibility (keyboard vs pointer interaction)
			this.selfElement.addEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.keyDown, this._eventOnKeyDown);
			this.selfElement.addEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.MouseDown, this._eventOnMouseDown);
			this.selfElement.addEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.Click, this._eventOnClick);

			if (OSFramework.OSUI.Helper.DeviceInfo.GetBrowser() === OSFramework.OSUI.GlobalEnum.Browser.edge) {
				// Prevent the context menu from appearing when clicking on the dropdown multiple times in Edge browser
				this.selfElement.addEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.MouseUp, this._onMouseUpEvent);
			}

			//Set the WindowResize or OrientationChange based on if is a mobile device, in order to close the dropdown if it's open!
			if (OSFramework.OSUI.Helper.DeviceInfo.IsMobileDevice) {
				OSFramework.OSUI.Event.DOMEvents.Listeners.GlobalListenerManager.Instance.addHandler(
					OSFramework.OSUI.Event.DOMEvents.Listeners.Type.OrientationChange,
					this._eventOnOrientationChange
				);
				//Validates if the device is mobile or if is forcing desktop view.
				//This prevents the addition of a resize event (e.g. Keyboard Opens)
			} else if (
				OSFramework.OSUI.Helper.DeviceInfo.IsDesktop &&
				OSFramework.OSUI.Helper.DeviceInfo.HasCursorPointer
			) {
				OSFramework.OSUI.Event.DOMEvents.Listeners.GlobalListenerManager.Instance.addHandler(
					OSFramework.OSUI.Event.DOMEvents.Listeners.Type.WindowResize,
					this._eventOnWindowResize
				);
			}
		}

		// Remove Pattern Events
		private _unsetEvents(): void {
			this.selfElement.removeEventListener(Enum.Events.Change, this._onSelectedOptionEvent);
			this.selfElement.removeEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.keyDown, this._eventOnKeyDown);
			this.selfElement.removeEventListener(
				OSFramework.OSUI.GlobalEnum.HTMLEvent.MouseDown,
				this._eventOnMouseDown
			);
			this.selfElement.removeEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.Click, this._eventOnClick);
			this.selfElement.removeEventListener(OSFramework.OSUI.GlobalEnum.HTMLEvent.MouseUp, this._onMouseUpEvent);

			OSFramework.OSUI.Event.DOMEvents.Listeners.GlobalListenerManager.Instance.removeHandler(
				OSFramework.OSUI.Event.DOMEvents.Listeners.Type.OrientationChange,
				this._eventOnOrientationChange
			);

			OSFramework.OSUI.Event.DOMEvents.Listeners.GlobalListenerManager.Instance.removeHandler(
				OSFramework.OSUI.Event.DOMEvents.Listeners.Type.WindowResize,
				this._eventOnWindowResize
			);
		}

		/**
		 * Create the provider instance
		 *
		 * @protected
		 */
		protected createProviderInstance(): void {
			// Create the provider instance
			this.provider = window.VirtualSelect.init(this.virtualselectOpts);

			/* NOTE: When user change the URL and then click at browser back button we're getting an error. This happen because library (VS - VirtualSelect) creates a new instance of the same object and assign it into an array of VS objects that are in the same screen (in this case 2 equal VS objects since we're creating a new VS instance for each Dropdown), that said and in order to avoid this issue, we must follow this approach. 
			Again, this only happens when user change directly the URL! */
			this.provider = Array.isArray(this.provider) ? this.provider[0] : this.provider;

			this.virtualselectConfigs = this.provider.$ele;
			// Since at native devices we're detaching the balloon from pattern context we must set this attribute to it in order to be possible create a relation between pattern default structure and the detached balloon!
			this.provider.$dropboxContainer.setAttribute(
				OSFramework.OSUI.GlobalEnum.HTMLAttributes.Name,
				this.uniqueId
			);

			if (OSFramework.OSUI.Helper.DeviceInfo.HasAccessibilityEnabled) {
				OSFramework.OSUI.Helper.Dom.Styles.AddClass(
					this.provider.$dropboxContainer,
					OSFramework.OSUI.Constants.HasAccessibilityClass
				);
			}

			if (this._hasCustomZindex) {
				OSFramework.OSUI.Helper.Dom.Styles.AddClass(
					this.provider.$dropboxContainer,
					Enum.CssClass.HasCustomZIndex
				);
			}

			// Since the balloon is rendered outside of the pattern context, its key/mouse events must be listened to at its container
			this.provider.$dropboxContainer.addEventListener(
				OSFramework.OSUI.GlobalEnum.HTMLEvent.keyDown,
				this._eventOnKeyDown
			);
			this.provider.$dropboxContainer.addEventListener(
				OSFramework.OSUI.GlobalEnum.HTMLEvent.MouseDown,
				this._eventOnMouseDown
			);
			// Capture phase, so a screen reader click at the search is detected even if the provider stops its propagation
			this.provider.$dropboxContainer.addEventListener(
				OSFramework.OSUI.GlobalEnum.HTMLEvent.Click,
				this._eventOnClick,
				true
			);
			// Keep the focus ring state after a redraw
			this._setKeyboardInteraction(this._isKeyboardInteraction);

			// Set provider Info to be used by setProviderConfigs API calls
			this.updateProviderEvents({
				name: Enum.ProviderInfo.Name,
				version: Enum.ProviderInfo.Version,
				events: this.virtualselectConfigs,
			});

			const _bodyEvent = OSFramework.OSUI.Event.DOMEvents.Listeners.GlobalListenerManager.Instance.events.get(
				OSFramework.OSUI.Event.DOMEvents.Listeners.Type.BodyOnClick
			) as OSFramework.OSUI.Event.DOMEvents.Listeners.IListener;

			if (_bodyEvent) {
				// Add events to change the global event triggering of body click on Open / Close
				this.selfElement.addEventListener(Enum.Events.BeforeOpen, () => {
					_bodyEvent.disableBodyClickEvent();
				});
				this.selfElement.addEventListener(Enum.Events.BeforeClose, () => {
					_bodyEvent.enableBodyClickEvent();
				});
			}

			/**
			 * Trigger Innitialized Event.
			 * - This is needed for the patterns based on a provider since at the Initialized Event at the
			 * Platform side, custom code can be added in order to add customization to the provider.
			 * - This way, Initialized Event will be triggered every time a redraw occurs.
			 */
			this.triggerPlatformInitializedEventCallback();
		}

		/**
		 * Syncs selection from the live provider into {@link AbstractVirtualSelectConfig.StartingSelection},
		 * then builds provider options and creates the instance.
		 *
		 * @protected
		 */
		protected prepareConfigs(): void {
			const selected = this.provider?.getSelectedOptions();
			if (selected) {
				this.configs.StartingSelection = [selected].flat() as DropDownOption[];
			}

			// Get the library configurations
			this.virtualselectOpts = this.configs.getProviderConfig();

			// Instance will be Created!
			this.createProviderInstance();
		}

		/**
		 * This method has no implementation on this pattern context!
		 *
		 * @protected
		 */
		protected setA11YProperties(): void {
			console.log(OSFramework.OSUI.GlobalEnum.WarningMessages.MethodNotImplemented);
		}

		/**
		 * Set the callbacks that will be assigned to the window click event
		 *
		 * @protected
		 */
		protected setCallbacks(): void {
			// Set the events callback reference
			this._eventOnWindowResize = this._onWindowResize.bind(this);
			this._eventOnOrientationChange = this._onOrientationChange.bind(this);
			this._eventOnClick = this._onClick.bind(this);
			this._eventOnKeyDown = this._onKeyDown.bind(this);
			this._eventOnMouseDown = this._onMouseDown.bind(this);
			this._onMouseUpEvent = this._onMouseUp.bind(this);
			this._onSelectedOptionEvent = this._onSelectedOption.bind(this);
		}

		/**
		 * This method has no implementation on this pattern context!
		 *
		 * @protected
		 */
		protected setHtmlElements(): void {
			console.log(OSFramework.OSUI.GlobalEnum.WarningMessages.MethodNotImplemented);
		}

		/**
		 * Unset callbacks that has been assigned to the element
		 *
		 * @protected
		 */
		protected unsetCallbacks(): void {
			this._eventOnClick = undefined;
			this._eventOnKeyDown = undefined;
			this._eventOnMouseDown = undefined;
			this._eventOnWindowResize = undefined;
			this._onSelectedOptionEvent = undefined;
			this.virtualselectConfigs = undefined;
			this.virtualselectOpts = undefined;
			this.provider = undefined;

			super.unsetCallbacks();
		}

		/**
		 * This method has no implementation on this pattern context!
		 *
		 * @protected
		 */
		protected unsetHtmlElements(): void {
			console.log(OSFramework.OSUI.GlobalEnum.WarningMessages.MethodNotImplemented);
		}

		/**
		 * Builds the Pattern
		 */
		public build(): void {
			super.build();

			this._setDropdownProps();

			this.setCallbacks();

			this._setUpEvents();

			this.prepareConfigs();

			this.finishBuild();
		}

		/**
		 * Update property value from a given property name at OnParametersChange
		 *
		 * @param propertyName the name of the property that will be changed
		 * @param propertyValue the new value that should be assigned to the given property name
		 */
		public changeProperty(propertyName: string, propertyValue: unknown): void {
			// Ensure Dropdown will be closed before any possible redraw, since provider needs it!
			this.virtualselectConfigs.close();
			// If/When we've the dropdown outside an IsDataFetched IF and OnParametersChannge where we're receiving (for both cases) a JSON string that must be parsed into an Object
			if (
				(propertyName === Enum.Properties.OptionsList || propertyName === Enum.Properties.StartingSelection) &&
				typeof propertyValue === 'string'
			) {
				propertyValue = JSON.parse(propertyValue);
			}

			super.changeProperty(propertyName, propertyValue);

			if (this.isBuilt) {
				switch (propertyName) {
					case OSFramework.OSUI.Patterns.Dropdown.Enum.Properties.IsDisabled:
						this._manageDisableStatus();
						break;
					case Enum.Properties.SanitizeDropdownValues:
					case Enum.Properties.NoOptionsText:
					case Enum.Properties.NoResultsText:
					case Enum.Properties.OptionsList:
					case Enum.Properties.Prompt:
					case Enum.Properties.SearchPrompt:
						this.redraw();
						break;
					case Enum.Properties.StartingSelection:
						this.setValue(propertyValue as DropDownOption[]);
						break;
				}
			}
		}

		/**
		 * Clear any selected values from the Dropdown
		 *
		 * @param silentOnChangedEvent If True, OnChange event will not be triggered
		 */
		public clear(silentOnChangedEvent = true): void {
			this.virtualselectConfigs.reset(false, silentOnChangedEvent);
		}

		/**
		 * Method used to close the Dropdown if is opened
		 */
		public close(): void {
			// SetTimeout is needed in order to ensure there is no conflit between OnClickBody and a button click that trigger this method.
			if (this.provider.isOpened()) {
				OSFramework.OSUI.Helper.AsyncInvocation(
					this.virtualselectConfigs.close.bind(this.virtualselectConfigs)
				);
			}
		}

		/**
		 * Set Dropdown as disabled
		 */
		public disable(): void {
			if (this.configs.IsDisabled === false && this.provider !== undefined) {
				this.configs.IsDisabled = true;
				this.provider.$ele.disable();
			}
		}

		/**
		 * Destroy the Dropdown.
		 */
		public dispose(): void {
			if (this.isBuilt) {
				/* Due to VirtualSelect (VS) library implementation we must check if the provider is an array of elements in screen...
				- by default, library will have an object instance containing all the Dropdowns (DDs) that has been added to screen, which we're not using since we're creating an instance for each DD added and store it at **this.provider**;
				- this was only happens when there are DDs in several screens and we're navigating through them;
				- during screen navigation, platform will create the new screen before removing the old one, at that moment VS will add a new instance to it's context (our this.provider), that way we ends up on having an array of items that we must destroy instead only one as we had before this fix!
				- that's why we must check if we have an array of items at our this.provider and destroy all of them! */
				if (Array.isArray(this.provider)) {
					for (const element of this.provider) {
						element.destroy();
					}
				} else {
					this.provider.destroy();
				}
			}

			this._unsetEvents();
			this.unsetCallbacks();

			super.dispose();
		}

		/**
		 * Set Dropdown as enabled
		 */
		public enable(): void {
			if (this.configs.IsDisabled && this.provider !== undefined) {
				this.configs.IsDisabled = false;
				this.provider.$ele.enable();
			}
		}

		/**
		 * Get the selected values
		 */
		public getSelectedValues(): string {
			let optionsSelected = this.getSelectedOptionsStructure();

			if (optionsSelected !== undefined && optionsSelected.length > 0) {
				optionsSelected = optionsSelected.map(function (option) {
					return {
						group_name:
							option.customData && option.customData.group_name ? option.customData.group_name : '',
						description:
							option.customData && option.customData.description ? option.customData.description : '',
						...option,
					};
				});
				return JSON.stringify(optionsSelected);
			}
			return '';
		}

		/**
		 * Method used to open the Dropdown
		 */
		public open(): void {
			// When opened from outside (e.g. through a button), keep the focus ring if that element was used with keyboard
			if (this.provider.isOpened() === false) {
				const activeElem = document.activeElement;
				// Text fields always match :focus-visible, so they cannot tell keyboard from pointer
				const isTextField = activeElem?.matches(OSFramework.OSUI.GlobalEnum.CSSSelectors.TextField) ?? false;
				this._setKeyboardInteraction(isTextField === false && (activeElem?.matches(':focus-visible') ?? false));
			}
			// SetTimeout is needed in order to ensure there is no conflit between OnClickBody and a button click that trigger this method.
			OSFramework.OSUI.Helper.AsyncInvocation(this.virtualselectConfigs.open.bind(this.virtualselectConfigs));
		}

		/**
		 * Method used to register the provider callback
		 *
		 * @param eventName Event name that will be assigned
		 * @param callback Function name that will be passed as a callback function to the event above
		 */
		public registerCallback(eventName: string, callback: OSFramework.OSUI.GlobalCallbacks.OSGeneric): void {
			switch (eventName) {
				case Enum.Events.OnSelected:
					if (this._platformEventSelectedOptCallback === undefined) {
						this._platformEventSelectedOptCallback = callback;
					}
					break;

				default:
					super.registerCallback(eventName, callback);
					break;
			}
		}

		/**
		 * @deprecated use 'SetVirtualSelectConfigs' client action through LowCode or 'OutSystems.OSUI.Patterns.DropdownAPI.SetProviderConfigs()' API instead.
		 */
		public setHiddenInputWrapperAriaLabelVal(value?: string): void {
			console.warn(
				'setHiddenInputWrapperAriaLabelVal(...), is deprecated. Please use `SetVirtualSelectConfigs` client action through LowCode or `OutSystems.OSUI.Patterns.DropdownAPI.SetProviderConfigs(...)` JS API instead.'
			);

			this.setProviderConfigs({
				ariaLabelText: value,
			});
		}

		/**
		 * Method used to set all the extended VirtualSelect properties across the different types of instances
		 *
		 * @param newConfigs Provider options to merge into the current configuration
		 */
		public setProviderConfigs(newConfigs: VirtualSelectOpts): void {
			// Flag a custom zIndex before the redraw
			this._hasCustomZindex = newConfigs.zIndex !== undefined;
			this.configs.setExtensibilityConfigs(newConfigs);
			this.redraw();
			super.setProviderConfigs(newConfigs);
		}

		/**
		 * Method used to set the Dropdown options values dynamically
		 *
		 * @param optionsToSelect List of options to bet set
		 * @param silentOnChangedEvent If True, OnChange event will not be triggered
		 */
		public setValue(optionsToSelect: DropDownOption[], silentOnChangedEvent = true): void {
			// Make async call to wait for fetching data when the setValues API is called inside on OnAfterFecth
			OSFramework.OSUI.Helper.AsyncInvocation(() => {
				const selectedValues = this.getSelectedOptionsStructure().map((value) => value.value) || [];
				let valuesToSelect: string[] = [];

				if (optionsToSelect.length > 0) {
					if (this.virtualselectOpts.multiple) valuesToSelect = optionsToSelect.map((option) => option.value);
					else valuesToSelect = [optionsToSelect[0].value];
				}

				if (valuesToSelect.sort().join(' ') !== selectedValues.sort().join(' '))
					this.virtualselectConfigs.setValue(valuesToSelect, silentOnChangedEvent);
			});
		}

		/**
		 * Toggle the dropbox as popup on small screen like mobile
		 */
		public togglePopup(isEnabled: boolean): void {
			if (this.configs.ShowDropboxAsPopup !== isEnabled) {
				this.configs.ShowDropboxAsPopup = isEnabled;
				this.redraw();
			}
		}

		/**
		 * Set the validation status, and also pass the message to show
		 *
		 * @param isValid if the dropdown is valid or not
		 * @param validationMessage the text message to show
		 */
		public validation(isValid: boolean, validationMessage: string): void {
			if (isValid === false) {
				OSFramework.OSUI.Helper.Dom.Styles.AddClass(this.selfElement, Enum.CssClass.NotValid);
				this._addErrorMessage(validationMessage);
			} else {
				OSFramework.OSUI.Helper.Dom.Styles.RemoveClass(this.selfElement, Enum.CssClass.NotValid);

				const errorMessageElement = OSFramework.OSUI.Helper.Dom.ClassSelector(
					this.selfElement.parentElement,
					Enum.CssClass.ErrorMessage
				);

				// If error message has been added already, remove it!
				if (errorMessageElement) {
					errorMessageElement.remove();
				}
			}
		}

		// Common methods all Dropdowns must implement!
		protected abstract getSelectedOptionsStructure(): DropDownOption[];
	}
}
