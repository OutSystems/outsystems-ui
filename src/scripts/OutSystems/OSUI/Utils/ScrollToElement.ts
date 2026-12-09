/* eslint-disable @typescript-eslint/no-unused-vars */
namespace OutSystems.OSUI.Utils {
	/**
	 * Function to scroll to a given element
	 *
	 * @param ElementId Id of the element to scroll to
	 * @param [IsSmooth=true] True to scroll smoothly
	 * @param [OffSet=0] Offset from the top of the element, in pixels
	 * @param [ElementParentClass] Class of the scrollable parent, used to compute the scroll offset
	 * @param [ScrollDelay] Delay before scrolling, in milliseconds
	 */
	export function ScrollToElement(
		ElementId: string,
		IsSmooth = true,
		OffSet = 0,
		ElementParentClass?: string,
		ScrollDelay?: number
	): string {
		const result = OutSystems.OSUI.Utils.CreateApiResponse({
			errorCode: ErrorCodes.Utilities.FailScrollToElement,
			callback: () => {
				const elementToScrollTo = OSFramework.OSUI.Helper.Dom.GetElementById(ElementId);

				setTimeout(() => {
					if (elementToScrollTo) {
						// Set the scroll behavior to be applied
						const scrollBehavior = IsSmooth
							? OSFramework.OSUI.GlobalEnum.ScrollBehavior.Smooth
							: OSFramework.OSUI.GlobalEnum.ScrollBehavior.Auto;

						// The container to scroll and its target position, leaving room for a fixed header
						const target = OSFramework.OSUI.Helper.ScrollTarget.Get(
							elementToScrollTo,
							OffSet,
							ElementParentClass
						);

						target.container?.scrollTo({
							top: target.top,
							left: 0,
							behavior: scrollBehavior,
						});
					}
				}, ScrollDelay);
			},
		});

		return result;
	}
}
