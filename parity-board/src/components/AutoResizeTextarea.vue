<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    rows?: number
  }>(),
  {
    rows: 2,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
let resizeObserver: ResizeObserver | null = null
let lastWidth = 0

const resizeToContent = () => {
  const el = textareaRef.value
  if (!el) return

  el.style.minHeight = '0px'
  el.style.height = 'auto'

  const style = window.getComputedStyle(el)
  const borderY = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth)
  const contentHeight = Math.ceil(el.scrollHeight + borderY)

  el.style.minHeight = `${contentHeight}px`
  el.style.height = `${contentHeight}px`
}

const handleInput = (event: Event) => {
  const target = event.target
  if (!(target instanceof HTMLTextAreaElement)) return
  emit('update:modelValue', target.value)
  resizeToContent()
}

watch(
  () => props.modelValue,
  () => {
    void nextTick(resizeToContent)
  },
)

onMounted(() => {
  const el = textareaRef.value
  if (!el) return

  resizeToContent()
  lastWidth = Math.round(el.clientWidth)

  if (typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(() => {
    const width = Math.round(el.clientWidth)
    if (width === 0 || width === lastWidth) return
    lastWidth = width
    resizeToContent()
  })
  resizeObserver.observe(el)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <textarea
    ref="textareaRef"
    :value="modelValue"
    :rows="rows"
    class="overflow-hidden"
    @input="handleInput"
  />
</template>
