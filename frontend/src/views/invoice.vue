<!-- InvoiceGenerator.vue (thin parent) -->
<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-6">
    <InvoiceBuilderView v-if="!builder.generatedInvoice.value" :builder="builder" />
    <PosReceiptView
      v-else
      :invoice="builder.generatedInvoice.value"
      :line-items="builder.lineItems.value"
      :table-number="builder.tableNumber.value"
      :server-name="builder.serverName.value"
      :payment-method="builder.paymentMethod.value"
      :subtotal-khr="builder.subtotalKhr.value"
      :tax-khr="builder.taxKhr.value"
      :payable-total="builder.payableTotal.value"
      :rounding-adjustment="builder.roundingAdjustment.value"
      :format-khr="builder.formatKhr"
      :format-rounding="builder.formatRounding"
      @back="builder.backToBuilder"
      @download="() => console.log('Download invoice:', builder.generatedInvoice.value?.invoiceNo)"
    />
  </div>
</template>

<script setup lang="ts">
import { useInvoiceBuilder } from '@/composables/useInvoiceBuilder'
import InvoiceBuilderView from '@/components/InvoiceBuilderView.vue'
import PosReceiptView from '@/components/PosReceiptView.vue'

const builder = useInvoiceBuilder()
</script>