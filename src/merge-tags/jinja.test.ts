// Copyright (c) 2026, Avunu LLC and contributors
// For license information, please see license.txt

import assert from "node:assert/strict";
import { test } from "node:test";
import { splitTags, toJinja } from "./jinja.ts";

test("a tag is found among text, whatever its spacing", () => {
	assert.deepEqual(splitTags("Dear {{first_name}} of {{ doc.company }}!"), [
		"Dear ",
		{ value: "first_name" },
		" of ",
		{ value: "doc.company" },
		"!",
	]);
});

test("every form the pickers write is read back", () => {
	const written = [
		"first_name",
		"doc.customer",
		'doc.get_formatted("grand_total")',
		"frappe.utils.formatdate(nowdate())",
		"nowdate()",
	];
	for (const value of written) assert.deepEqual(splitTags(toJinja(value)), [{ value }]);
});

test("statements, filters and longer expressions stay text", () => {
	for (const text of [
		"{% if first_name %}Hi{% endif %}",
		"{{ first_name | upper }}",
		"{{ first_name or 'friend' }}",
		"{{ 7 * 7 }}",
		"{{- first_name -}}",
		"{{- first_name }}",
		"{{ first_name -}}",
		"{{ }}",
		"{{ first_name",
		"no tags",
	]) {
		assert.deepEqual(splitTags(text), [text]);
	}
});
