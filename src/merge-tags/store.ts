// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

/**
 * The merge tags of one field, from the apps' `merge_tag_sources` hooks
 * (ui_text_editor/merge_tags.py).
 */

import { reactive } from "vue";

export interface MergeTag {
	/** The Jinja expression, without its braces. */
	value: string;
	label: string;
	group?: string;
}

export interface MergeTagStore {
	readonly state: { tags: MergeTag[]; loading: boolean };
	/** Read the tags again if the form fields they depend on changed. */
	load(): Promise<void>;
	/** What a tag is called; its expression when no source knows it. */
	label(value: string): string;
}

/** The form a field is in, as far as its tags need it. */
export interface MergeTagForm {
	doctype: string;
	fieldname: string;
	/** The form's document, now. */
	doc: () => Record<string, unknown> | undefined;
}

/** The field's tags, or nothing when no app declares a source for it. */
export function mergeTagStore({ doctype, fieldname, doc }: MergeTagForm): MergeTagStore | undefined {
	const dependsOn = frappe.boot.merge_tag_fields?.[doctype]?.[fieldname];
	if (!dependsOn) return undefined;

	const state = reactive<MergeTagStore["state"]>({ tags: [], loading: false });
	let loaded: string | undefined;
	let request: Promise<void> | undefined;

	async function fetchTags(values: string): Promise<void> {
		state.loading = true;
		try {
			const { message } = await frappe.call<MergeTag[]>({
				method: "ui_text_editor.merge_tags.get_merge_tags",
				type: "GET",
				args: { doctype, fieldname, values },
			});
			// The form may have moved on to other values meanwhile.
			if (loaded === values) state.tags = message ?? [];
		} catch {
			// The desk has shown the error. Asked again, try again.
			if (loaded === values) loaded = undefined;
		} finally {
			if (loaded === values || loaded === undefined) state.loading = false;
		}
	}

	return {
		state,
		load() {
			const source = doc() ?? {};
			const values = JSON.stringify(
				Object.fromEntries(dependsOn.map((field) => [field, source[field] ?? null])),
			);
			if (values !== loaded || !request) {
				loaded = values;
				request = fetchTags(values);
			}
			return request;
		},
		label: (value) => state.tags.find((tag) => tag.value === value)?.label ?? value,
	};
}
