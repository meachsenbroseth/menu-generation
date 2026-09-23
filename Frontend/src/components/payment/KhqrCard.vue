<template>
  <div
    class="w-full max-w-[340px] sm:max-w-[360px] mx-auto bg-white rounded-2xl border border-border/80 shadow-md p-4 sm:p-5 flex flex-col items-center text-center"
  >
    <!-- ─── Raw ABA KHQR Image Container ──────────────────────────────── -->
    <div class="w-full flex items-center justify-center">
      <img
        v-if="qrImage"
        :src="qrImage"
        alt="ABA KHQR Payment"
        class="w-auto h-auto max-w-[280px] sm:max-w-[300px] max-h-[48vh] sm:max-h-[50vh] object-contain select-none rounded-lg transition-transform duration-200 hover:scale-[1.01]"
      />

      <!-- Simplified Plain Placeholder State -->
      <div
        v-else
        class="w-full max-w-[260px] aspect-[1/1.6] max-h-[48vh] sm:max-h-[50vh] flex flex-col items-center justify-center bg-neutral-50 border border-dashed border-neutral-200 rounded-xl text-neutral-400 p-4 space-y-2"
      >
        <div class="size-8 rounded-full border-2 border-neutral-300 border-t-primary animate-spin" />
        <span class="text-xs font-medium text-neutral-500">Generating ABA KHQR...</span>
      </div>
    </div>

    <!-- ─── Footer Caption: Phrasing Pattern ──────────────────────────── -->
    <p class="mt-3 text-xs text-neutral-500 text-center font-medium leading-relaxed max-w-[280px]">
      Scan with ABA Mobile, or other Mobile Banking App supporting KHQR
    </p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    qrImage?: string | null
  }>(),
  {
    qrImage: null,
  },
)
</script>
