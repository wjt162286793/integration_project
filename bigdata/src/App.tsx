import { useEffect, useState } from 'react';
import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import RouterCom from './router';
import { GlobalContext,globalData } from '@/global/context';
import { getUiPreferences, subscribeUiPreferences, controlTheme } from '../../shared/ui-runtime';
import type { UiPreferences } from '../../shared/ui-runtime';

function App() {
  const [uiPreferences, setUiPreferences] = useState<UiPreferences>(getUiPreferences);

  useEffect(() => subscribeUiPreferences(setUiPreferences), []);

  return (
    <ConfigProvider
      locale={uiPreferences.locale === 'en-US' ? enUS : zhCN}
      theme={controlTheme(uiPreferences.theme)}
    >
      <GlobalContext.Provider value={globalData}>
        <RouterCom />
      </GlobalContext.Provider>
    </ConfigProvider>
        
  )
}

export default App
