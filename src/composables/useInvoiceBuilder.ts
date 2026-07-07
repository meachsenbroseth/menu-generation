// composables/useInvoiceBuilder.ts
import { ref, computed } from 'vue'

export interface MenuItem {
  id: string
  name: string
  category: string
  priceKhr: number
  image: string
}
export interface LineItem extends MenuItem { qty: number }
export interface GeneratedInvoice { invoiceNo: string; date: string }

const menuCatalog: MenuItem[] = [
  { id: '1', name: 'Khmer Spring Rolls', category: 'Appetizers', priceKhr: 26000, image: 'https://picsum.photos/seed/spring-rolls/200/200' },
  { id: '2', name: 'Crispy Fried Calamari', category: 'Appetizers', priceKhr: 32000, image: 'https://picsum.photos/seed/calamari/200/200' },
  { id: '3', name: 'Lok Lak', category: 'Main Course', priceKhr: 30000, image: 'https://picsum.photos/seed/lok-lak/200/200' },
  { id: '4', name: 'Amok Trey', category: 'Main Course', priceKhr: 34000, image: 'https://picsum.photos/seed/amok-trey/200/200' },
  { id: '5', name: 'Sticky Rice with Mango', category: 'Desserts', priceKhr: 14000, image: 'https://picsum.photos/seed/sticky-rice/200/200' },
  { id: '6', name: 'Iced Coffee', category: 'Drinks', priceKhr: 8000, image: 'https://picsum.photos/seed/iced-coffee/200/200' },
]

export function useInvoiceBuilder() {
  const searchQuery = ref('')
  const activeCategory = ref('All')
  const lineItems = ref<LineItem[]>([])
  const tableNumber = ref('')
  const serverName = ref('')
  const paymentMethod = ref<'KHQR' | 'Cash' | 'Card'>('KHQR')
  const generatedInvoice = ref<GeneratedInvoice | null>(null)

  const categories = computed(() => ['All', ...new Set(menuCatalog.map(i => i.category))])

  const filteredCatalog = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    return menuCatalog.filter(item => {
      const matchesQuery = !q || item.name.toLowerCase().includes(q)
      const matchesCategory = activeCategory.value === 'All' || item.category === activeCategory.value
      return matchesQuery && matchesCategory
    })
  })

  const isAdded = (id: string) => lineItems.value.some(li => li.id === id)

  function addItem(item: MenuItem) {
    const existing = lineItems.value.find(li => li.id === item.id)
    existing ? existing.qty++ : lineItems.value.push({ ...item, qty: 1 })
  }

  function setQty(id: string, qty: number) {
    const item = lineItems.value.find(li => li.id === id)
    if (!item) return
    qty <= 0 ? removeLineItem(id) : (item.qty = qty)
  }

  function incrementQty(id: string) {
    const item = lineItems.value.find(li => li.id === id)
    if (item) item.qty++
  }

  function decrementQty(id: string) {
    const item = lineItems.value.find(li => li.id === id)
    if (!item) return
    item.qty--
    if (item.qty <= 0) removeLineItem(id)
  }

  const removeLineItem = (id: string) => { lineItems.value = lineItems.value.filter(li => li.id !== id) }
  const clearOrder = () => { lineItems.value = [] }

  const taxRate = 0.1
  const subtotalKhr = computed(() => lineItems.value.reduce((sum, i) => sum + i.qty * i.priceKhr, 0))
  const taxKhr = computed(() => Math.round(subtotalKhr.value * taxRate))
  const totalKhr = computed(() => subtotalKhr.value + taxKhr.value)
  const payableTotal = computed(() => Math.round(totalKhr.value / 100) * 100)
  const roundingAdjustment = computed(() => payableTotal.value - totalKhr.value)

  const canGenerate = computed(() =>
    lineItems.value.length > 0 && tableNumber.value.trim() !== '' && serverName.value.trim() !== ''
  )

  function generateInvoice() {
    if (!canGenerate.value) return
    const now = new Date()
    const invoiceNo = `POS-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 900) + 100)}`
    generatedInvoice.value = {
      invoiceNo,
      date: now.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }),
    }
  }

  const backToBuilder = () => { generatedInvoice.value = null }
  const formatKhr = (v: number) => v.toLocaleString('en-US')
  const formatRounding = (v: number) => (v === 0 ? '0' : `${v > 0 ? '+' : ''}${v.toLocaleString('en-US')}`)

  return {
    menuCatalog, categories, activeCategory, searchQuery, filteredCatalog,
    lineItems, isAdded, addItem, setQty, incrementQty, decrementQty, removeLineItem, clearOrder,
    tableNumber, serverName, paymentMethod,
    subtotalKhr, taxKhr, totalKhr, payableTotal, roundingAdjustment,
    canGenerate, generatedInvoice, generateInvoice, backToBuilder,
    formatKhr, formatRounding,
  }
}