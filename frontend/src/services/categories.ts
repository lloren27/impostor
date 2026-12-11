import { BACKEND_URL } from '@/services/backendUrl'

export interface CategoryOption {
  id: string
  label: { es: string; en: string }
}

let categoryOptionsRequest: Promise<CategoryOption[]> | null = null

function isCategoryOption(value: unknown): value is CategoryOption {
  if (!value || typeof value !== 'object') return false
  const option = value as Record<string, unknown>
  if (typeof option.id !== 'string' || !option.label || typeof option.label !== 'object') return false

  const label = option.label as Record<string, unknown>
  return typeof label.es === 'string' && typeof label.en === 'string'
}

export function fetchCategoryOptions(): Promise<CategoryOption[]> {
  if (!categoryOptionsRequest) {
    categoryOptionsRequest = fetch(`${BACKEND_URL}/categories`)
      .then(async (response) => {
        if (!response.ok) throw new Error('CATEGORY_OPTIONS_UNAVAILABLE')
        const payload: unknown = await response.json()
        if (!Array.isArray(payload)) throw new Error('INVALID_CATEGORY_OPTIONS')

        const options = payload.filter(isCategoryOption)
        if (options.length === 0) throw new Error('INVALID_CATEGORY_OPTIONS')
        return options
      })
      .catch((error: unknown) => {
        categoryOptionsRequest = null
        throw error
      })
  }

  return categoryOptionsRequest
}

export function getCategoryLabel(options: CategoryOption[], id: string, locale: string): string {
  const language = locale === 'en' ? 'en' : 'es'
  const category = options.find((option) => option.id === id)
  if (category) return category.label[language]
  if (id === 'famous') return language === 'en' ? 'Famous people' : 'Famosos'
  if (id === 'animals') return language === 'en' ? 'Animals' : 'Animales'
  if (id === 'random') return language === 'en' ? 'Random' : 'Aleatorio'
  return id
}
