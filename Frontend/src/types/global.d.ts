import '@vue/runtime-core'
import 'vue-i18n'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $t: (...args: any[]) => string
    $d: (...args: any[]) => string
    $n: (...args: any[]) => string
    $te: (key: string, locale?: string) => boolean
    $tm: (key: string) => any
  }
}

export {}
