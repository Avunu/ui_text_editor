// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

import { createApp } from "vue";
import { adopt } from "../scope";
import MergeTagPicker from "./MergeTagPicker.vue";
import type { MergeTagStore } from "./store";

export interface PickOptions {
	store: MergeTagStore;
	anchor: { left: number; top: number; bottom: number };
	onPick: (value: string) => void;
	/** Closed with nothing picked. */
	onCancel?: () => void;
}

let close: (() => void) | undefined;

/** Open the merge tag picker. One is open at a time. */
export function pickMergeTag({ store, anchor, onPick, onCancel }: PickOptions): void {
	close?.();
	const container = document.createElement("div");
	adopt(container);
	container.style.setProperty("position", "relative");
	document.body.append(container);

	const app = createApp(MergeTagPicker, {
		store,
		anchor,
		onPick: (value: string) => finish(() => onPick(value)),
		onClose: () => finish(onCancel),
	});
	const dispose = () => {
		close = undefined;
		app.unmount();
		container.remove();
	};
	let done = false;
	function finish(then?: () => void): void {
		// Removing the focused input is a focusout too.
		if (done) return;
		done = true;
		dispose();
		then?.();
	}
	close = () => finish(onCancel);
	app.mount(container);
}
