// composables/useInvoiceBuilder.ts
import { ref, computed, onMounted, getCurrentInstance } from 'vue'
import { toast } from 'vue-sonner'
import { fetchCatalog, createInvoice } from '@/api/invoice'
import type { InvoiceRecord, CreateInvoicePayload } from '@/types/invoice'

export interface MenuItem {
  id: string
  name: string
  category: string
  priceKhr: number
  image: string
  inStock: boolean
}
export interface LineItem extends MenuItem {
  qty: number
}
export type ReceiptLineItem = Omit<LineItem, 'inStock'>
export interface GeneratedInvoice {
  invoiceNo: string
  date: string
  restaurantNameSnapshot?: string | null
  restaurantAddressSnapshot?: string | null
  restaurantPhoneSnapshot?: string | null
  restaurantTaxIdSnapshot?: string | null
}

export function useInvoiceBuilder() {
  const menuCatalog = ref<MenuItem[]>([])
  const isLoadingCatalog = ref(false)
  const isSubmitting = ref(false)

  const searchQuery = ref('')
  const activeCategory = ref('All')
  const lineItems = ref<LineItem[]>([])
  const tableNumber = ref('')
  const serverName = ref('')
  const paymentMethod = ref<'KHQR' | 'Cash' | 'Card'>('KHQR')

  // State from server response after invoice creation
  const serverInvoice = ref<InvoiceRecord | null>(null)
  const generatedInvoice = ref<GeneratedInvoice | null>(null)
  const receiptLineItems = ref<ReceiptLineItem[]>([])
  const receiptSubtotalKhr = ref(0)
  const receiptPayableTotal = ref(0)
  const receiptRoundingAdjustment = ref(0)
  const receiptTableNumber = ref('')
  const receiptServerName = ref('')
  const receiptPaymentMethod = ref('')

  async function loadCatalog() {
    isLoadingCatalog.value = true
    try {
      const res = await fetchCatalog()
      menuCatalog.value = (res.items || []).map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        priceKhr: item.priceKhr,
        image: item.image || item.imageUrl || '',
        inStock: item.inStock,
      }))
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to load menu catalog'
      toast.error(msg)
    } finally {
      isLoadingCatalog.value = false
    }
  }

  if (getCurrentInstance()) {
    onMounted(() => {
      loadCatalog()
    })
  }

  const categories = computed(() => ['All', ...new Set(menuCatalog.value.map((i) => i.category))])

  const filteredCatalog = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    return menuCatalog.value.filter((item) => {
      const matchesQuery = !q || item.name.toLowerCase().includes(q)
      const matchesCategory = activeCategory.value === 'All' || item.category === activeCategory.value
      return matchesQuery && matchesCategory
    })
  })

  const isAdded = (id: string) => lineItems.value.some((li) => li.id === id)

  function addItem(item: MenuItem) {
    if (!item.inStock) {
      toast.error(`"${item.name}" is out of stock.`)
      return
    }
    const existing = lineItems.value.find((li) => li.id === item.id)
    existing ? existing.qty++ : lineItems.value.push({ ...item, qty: 1 })
  }

  function setQty(id: string, qty: number) {
    const item = lineItems.value.find((li) => li.id === id)
    if (!item) return
    qty <= 0 ? removeLineItem(id) : (item.qty = qty)
  }

  function incrementQty(id: string) {
    const item = lineItems.value.find((li) => li.id === id)
    if (item) item.qty++
  }

  function decrementQty(id: string) {
    const item = lineItems.value.find((li) => li.id === id)
    if (!item) return
    item.qty--
    if (item.qty <= 0) removeLineItem(id)
  }

  const removeLineItem = (id: string) => {
    lineItems.value = lineItems.value.filter((li) => li.id !== id)
  }
  const clearOrder = () => {
    lineItems.value = []
  }

  const subtotalKhr = computed(() => lineItems.value.reduce((sum, i) => sum + i.qty * i.priceKhr, 0))
  const totalKhr = computed(() => subtotalKhr.value)
  const payableTotal = computed(() => Math.round(totalKhr.value / 100) * 100)
  const roundingAdjustment = computed(() => payableTotal.value - totalKhr.value)

  // Items in the draft that are no longer in stock (e.g. catalog refreshed or
  // stock changed after the item was added). The server rejects these too.
  function isLineItemOutOfStock(item: LineItem) {
    const catalogItem = menuCatalog.value.find((entry) => entry.id === item.id)
    return catalogItem ? !catalogItem.inStock : !item.inStock
  }

  const outOfStockLineItems = computed(() =>
    lineItems.value.filter((item) => isLineItemOutOfStock(item)),
  )
  const hasOutOfStockInDraft = computed(() => outOfStockLineItems.value.length > 0)

  const canGenerate = computed(
    () => lineItems.value.length > 0 && !hasOutOfStockInDraft.value,
  )

  async function submitInvoice() {
    if (!canGenerate.value) {
      if (hasOutOfStockInDraft.value) {
        toast.error('Remove out-of-stock items before generating the invoice.')
      } else {
        toast.error('Please add at least one item to generate an invoice.')
      }
      return
    }

    isSubmitting.value = true
    try {
      const payload: CreateInvoicePayload = {
        items: lineItems.value.map((item) => ({
          menuItemId: item.id,
          quantity: item.qty,
        })),
        paymentMethod: paymentMethod.value.toLowerCase(),
        tableNumber: tableNumber.value.trim() || undefined,
        serverName: serverName.value.trim() || undefined,
      }

      const saved = await createInvoice(payload)
      serverInvoice.value = saved

      // Populate receipt view state strictly from the server's persisted numbers & snapshots
      receiptLineItems.value = saved.items.map((item) => ({
        id: item.menuItemId || item.id,
        name: item.nameSnapshot || item.name,
        category: item.category || '',
        priceKhr: item.priceKhr,
        image: item.image || '',
        qty: item.quantity,
      }))

      receiptSubtotalKhr.value = saved.subtotalKhr
      receiptPayableTotal.value = saved.payableTotal ?? saved.totalKhr
      receiptRoundingAdjustment.value = saved.roundingAdjustment
      receiptTableNumber.value = saved.tableNumber || tableNumber.value
      receiptServerName.value = saved.serverName || serverName.value
      receiptPaymentMethod.value = (saved.paymentMethod || paymentMethod.value).toUpperCase()

      generatedInvoice.value = {
        invoiceNo: saved.invoiceNumber || saved.invoiceNo,
        date:
          saved.date ||
          new Date(saved.createdAt).toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
        restaurantNameSnapshot: saved.restaurantNameSnapshot ?? null,
        restaurantAddressSnapshot: saved.restaurantAddressSnapshot ?? null,
        restaurantPhoneSnapshot: saved.restaurantPhoneSnapshot ?? null,
        restaurantTaxIdSnapshot: saved.restaurantTaxIdSnapshot ?? null,
      }

      toast.success(`Invoice ${saved.invoiceNumber || saved.invoiceNo} created successfully`)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to create invoice'
      toast.error(message)
      generatedInvoice.value = null
    } finally {
      isSubmitting.value = false
    }
  }

  const generateInvoice = submitInvoice

  function backToBuilder() {
    generatedInvoice.value = null
    serverInvoice.value = null
    clearOrder()
    tableNumber.value = ''
    serverName.value = ''
  }

  const formatKhr = (v: number) => (v || 0).toLocaleString('en-US')
  const formatRounding = (v: number) =>
    v === 0 ? '0' : `${v > 0 ? '+' : ''}${(v || 0).toLocaleString('en-US')}`

  return {
    menuCatalog,
    isLoadingCatalog,
    isSubmitting,
    loadCatalog,
    categories,
    activeCategory,
    searchQuery,
    filteredCatalog,
    lineItems,
    isAdded,
    addItem,
    setQty,
    incrementQty,
    decrementQty,
    removeLineItem,
    clearOrder,
    tableNumber,
    serverName,
    paymentMethod,
    subtotalKhr,
    totalKhr,
    payableTotal,
    roundingAdjustment,
    outOfStockLineItems,
    hasOutOfStockInDraft,
    isLineItemOutOfStock,
    canGenerate,
    serverInvoice,
    generatedInvoice,
    receiptLineItems,
    receiptSubtotalKhr,
    receiptPayableTotal,
    receiptRoundingAdjustment,
    receiptTableNumber,
    receiptServerName,
    receiptPaymentMethod,
    submitInvoice,
    generateInvoice,
    backToBuilder,
    formatKhr,
    formatRounding,
  }
}
