<!-- Copyright (c) 2026, Avunu LLC and contributors
     For license information, please see license.txt -->

<!-- A searchable list of merge tags, at a point of the page. -->
<template>
	<div class="fixed inset-0" @pointerdown.self="emit('close')" @wheel.self="emit('close')">
		<div
			ref="panel"
			class="fixed flex w-72 flex-col rounded-8 border border-outline-gray-2 bg-surface-base text-ink-gray-8 shadow-2xl"
			:style="position"
			role="dialog"
			:aria-label="__('Insert merge tag')"
			@keydown.esc.stop.prevent="emit('close')"
			@focusout="onFocusOut"
		>
			<input
				ref="input"
				v-model="search"
				type="search"
				class="m-1.5 h-7 rounded-4 border border-outline-gray-2 bg-surface-base px-2 text-base focus:border-outline-gray-4 focus:outline-none focus:ring-0"
				role="combobox"
				aria-expanded="true"
				aria-controls="merge-tag-list"
				:aria-activedescendant="matches.length ? `merge-tag-${active}` : undefined"
				:placeholder="__('Search merge tags')"
				@keydown.down.prevent="move(1)"
				@keydown.up.prevent="move(-1)"
				@keydown.enter.prevent="choose(matches[active])"
			/>
			<div id="merge-tag-list" ref="list" class="max-h-64 overflow-y-auto px-1.5 pb-1.5" role="listbox">
				<template v-for="(tag, index) in matches" :key="tag.value">
					<div
						v-if="tag.group && tag.group !== matches[index - 1]?.group"
						class="px-2 pb-1 pt-2 text-xs font-medium text-ink-gray-5"
					>
						{{ tag.group }}
					</div>
					<div
						:id="`merge-tag-${index}`"
						class="flex cursor-pointer items-baseline justify-between gap-3 rounded-4 px-2 py-1.5"
						:class="{ 'bg-surface-gray-2': index === active }"
						role="option"
						:aria-selected="index === active"
						:title="toJinja(tag.value)"
						@pointermove="active = index"
						@pointerdown.prevent
						@click="choose(tag)"
					>
						<span class="truncate text-base">{{ tag.label }}</span>
						<span class="max-w-32 truncate font-mono text-xs text-ink-gray-4">{{ tag.value }}</span>
					</div>
				</template>
				<div v-if="!matches.length" class="px-2 py-3 text-sm text-ink-gray-5">{{ emptyText }}</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { toJinja } from "./jinja";
import type { MergeTag, MergeTagStore } from "./store";

const props = defineProps<{
	store: MergeTagStore;
	/** The top and bottom of the line the picker is for, and where on it. */
	anchor: { left: number; top: number; bottom: number };
}>();
const emit = defineEmits<{ pick: [value: string]; close: [] }>();

const { __ } = window;
const WIDTH = 288;
const HEIGHT = 312;
const GAP = 4;

const search = ref("");
const active = ref(0);
const input = useTemplateRef<HTMLInputElement>("input");
const list = useTemplateRef<HTMLElement>("list");
const panel = useTemplateRef<HTMLElement>("panel");

const position = computed(() => {
	const { left, top, bottom } = props.anchor;
	const x = Math.max(GAP, Math.min(left, window.innerWidth - WIDTH - GAP));
	const above = bottom + HEIGHT > window.innerHeight && top > window.innerHeight - bottom;
	return above
		? { left: `${x}px`, bottom: `${window.innerHeight - top + GAP}px` }
		: { left: `${x}px`, top: `${bottom + GAP}px` };
});

const matches = computed<MergeTag[]>(() => {
	const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
	return props.store.state.tags.filter((tag) => {
		const text = `${tag.label} ${tag.value} ${tag.group ?? ""}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
});

const emptyText = computed(() => {
	if (props.store.state.loading) return __("Loading...");
	if (search.value) return __("No merge tag matches");
	return __("This document has no merge tags yet. Choose what it is about first.");
});

watch(search, () => (active.value = 0));

function move(step: number): void {
	const count = matches.value.length;
	if (!count) return;
	active.value = (active.value + step + count) % count;
	nextTick(() =>
		list.value?.querySelector(`#merge-tag-${active.value}`)?.scrollIntoView({ block: "nearest" }),
	);
}

function choose(tag: MergeTag | undefined): void {
	if (tag) emit("pick", tag.value);
}

function onFocusOut(event: FocusEvent): void {
	if (event.relatedTarget instanceof Node && !panel.value?.contains(event.relatedTarget)) emit("close");
}

onMounted(() => {
	props.store.load();
	input.value?.focus();
});
</script>
