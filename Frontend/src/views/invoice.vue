<!-- invoice.vue -->
<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-6">
    <InvoiceBuilderView v-if="!builder.generatedInvoice.value" :builder="builder" />
    <PosReceiptView
      v-else
      :invoice="builder.generatedInvoice.value"
      :line-items="builder.receiptLineItems.value"
      :table-number="builder.receiptTableNumber.value || builder.tableNumber.value"
      :server-name="builder.receiptServerName.value || builder.serverName.value"
      :payment-method="builder.receiptPaymentMethod.value || builder.paymentMethod.value"
      :subtotal-khr="builder.receiptSubtotalKhr.value"
      :tax-khr="builder.receiptTaxKhr.value"
      :payable-total="builder.receiptPayableTotal.value"
      :rounding-adjustment="builder.receiptRoundingAdjustment.value"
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