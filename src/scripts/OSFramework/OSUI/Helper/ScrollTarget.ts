// eslint-disable-next-line @typescript-eslint/no-unused-vars
namespace OSFramework.OSUI.Helper {
	export abstract class ScrollTarget {
		// Checks whether a container can be scrolled on one axis: it clips its content and the content overflows
		private static _canScroll(overflow: string, scrollSize: number, clientSize: number): boolean {
			return (
				overflow !== GlobalEnum.CssProperties.Visible &&
				overflow !== GlobalEnum.CssProperties.Clip &&
				scrollSize - clientSize >= 1
			);
		}

		/**
		 * Gets the container that has to scroll to bring an element into view, and the scrollTop to scroll it to.
		 * The container is the closest ancestor with the elementParentClass, else the ios-bounce content on iOS,
		 * else the active screen. The top leaves room for a fixed header.
		 *
		 * @param element Element to bring into view
		 * @param offset Offset from the top of the element, in pixels
		 * @param elementParentClass Class of the scrollable parent, or an empty string for the default container
		 * @returns The container (undefined when there is none) and the scrollTop to scroll it to
		 */
		public static Get(
			element: HTMLElement,
			offset: number,
			elementParentClass: string
		): { container: HTMLElement | undefined; top: number } {
			// Selector for header fixed on Reactive templates and Native
			const isHeaderFixed =
				Dom.ClassSelector(document, GlobalEnum.CssClassElements.HeaderIsFixed) ||
				Dom.ClassSelector(document, GlobalEnum.CSSSelectors.LayoutNativeHeader);

			// Set ios-bounce selector
			const isIosBounce = Dom.ClassSelector(document, GlobalEnum.CSSSelectors.IosBounceScroll);

			// Set the default scroll HTML element
			let container = Dom.ClassSelector(document, GlobalEnum.CssClassElements.ActiveScreen);

			// Set default scrollable html element based on ios device with bounce class applied
			if (elementParentClass !== Constants.EmptyString) {
				const isElementParentClass = element.closest(Constants.Dot + elementParentClass);

				if (isElementParentClass) {
					container = isElementParentClass as HTMLElement;
				} else {
					console.warn(`The element with class '${elementParentClass}' doesn't exist on DOM.`);
				}
			} else if (isIosBounce) {
				container = isIosBounce;
			}

			// Set the base value to apply on scroll, calculating the difference between the current scroll position and element to scroll
			let top = container?.scrollTop + element.getBoundingClientRect().top + offset;

			// If fixed header, get the header height so that in the end it won't be covered by the header
			if (isHeaderFixed) {
				const header = Dom.ClassSelector(document, GlobalEnum.CssClassElements.Header);

				top = -(header?.offsetHeight ?? 0) + top;
			}

			return { container, top };
		}

		/**
		 * Checks whether scrolling a container to the given top, and to the inline start, moves it: false when it is
		 * already there, or when it cannot scroll on that axis.
		 *
		 * @param container Container that is scrolled
		 * @param top The scrollTop it is scrolled to (clamped to the scrollable range, as the browser does)
		 * @returns True when the scroll changes the container's position
		 */
		public static WillScroll(container: HTMLElement, top: number): boolean {
			const style = window.getComputedStyle(container);
			const maxTop = Math.max(container.scrollHeight - container.clientHeight, 0);
			const clampedTop = Math.min(Math.max(top, 0), maxTop);

			const movesTop =
				this._canScroll(style.overflowY, container.scrollHeight, container.clientHeight) &&
				Math.abs(container.scrollTop - clampedTop) >= 1;

			// left: 0 is the inline start in both directions (RTL scrollLeft is 0 or negative)
			const movesLeft =
				this._canScroll(style.overflowX, container.scrollWidth, container.clientWidth) &&
				Math.abs(container.scrollLeft) >= 1;

			return movesTop || movesLeft;
		}
	}
}
