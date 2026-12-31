// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

/** DocType -> template field -> the form fields its merge tags depend on. */
export type MergeTagFields = Record<string, Record<string, string[]>>;

declare module "frappe-types" {
	interface FrappeBoot {
		// app-owned: set by ui_text_editor/merge_tags.py
		merge_tag_fields?: MergeTagFields;
	}
}
