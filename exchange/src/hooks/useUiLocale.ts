import { useEffect, useState } from 'react'
import { getUiPreferences, subscribeUiPreferences } from '../../../shared/ui-runtime'
import type { UiLocale } from '../../../shared/ui-runtime'

export const useUiLocale = (): UiLocale => {
  const [locale, setLocale] = useState<UiLocale>(() => getUiPreferences().locale)

  useEffect(() => subscribeUiPreferences((preferences) => setLocale(preferences.locale)), [])

  return locale
}
