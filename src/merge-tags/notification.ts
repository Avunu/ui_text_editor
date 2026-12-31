// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

/**
 * The merge tag picker on the Notification form.
 *
 * A Notification's message is a Code field, for templates with logic in them, so it keeps frappe's
 * code editor and gets the picker as a button.
 */

import { toJinja } from "./jinja";
import { pickMergeTag } from "./picker";
import { mergeTagStore } from "./store";

const BUTTON = "merge-tag-button";

/** The part of an Ace editor this uses. */
interface AceEditor {
	insert(text: string): void;
	focus(): void;
}

export function installNotificationPicker(): void {
	frappe.ui.form.on("Notification", {
		refresh(frm) {
			const field = frm.get_field("message") as unknown as {
				$wrapper: JQuery;
				editor?: AceEditor;
				df: { read_only?: 0 | 1 };
			};
			const store = mergeTagStore({
				doctype: frm.doctype,
				fieldname: "message",
				doc: () => frm.doc as unknown as Record<string, unknown>,
			});
			if (!field || !store || field.$wrapper.find(`.${BUTTON}`).length) return;

			const button = document.createElement("button");
			button.type = "button";
			button.className = `btn btn-default btn-xs ${BUTTON}`;
			button.style.marginBottom = "var(--margin-sm)";
			button.textContent = __("Insert Merge Tag");
			button.addEventListener("click", () => {
				pickMergeTag({
					store,
					anchor: button.getBoundingClientRect(),
					onPick: (value) => {
						field.editor?.insert(toJinja(value));
						field.editor?.focus();
					},
				});
			});
			field.$wrapper.find(".control-input-wrapper").first().prepend(button);
		},
	});
}
