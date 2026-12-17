import type { Overview } from '@/api'
import React, { useEffect, useRef } from 'react'
import * as echarts from './charts'
import { useUiLocale } from '@/hooks/useUiLocale'

const RightCom: React.FC<{ overview: Overview }> = ({ overview }) => {
  const locale = useUiLocale()
  const isEnglish = locale === 'en-US'
  const refs = useRef(Array.from({ length: 3 }, () => React.createRef<HTMLDivElement>())).current
  useEffect(() => {
    const charts = refs.map((ref) => ref.current ? echarts.init(ref.current, 'dark') : null)
    const months = isEnglish
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
    const moduleLabels: Record<string, string> = {
      数字资产: 'Digital Assets',
      数据看板: 'Analytics',
      模型构建: 'Model Builder',
      文件管理: 'File Management',
    }
    const options = [
      {
        title: { text: isEnglish ? 'Module Usage' : '模块使用量占比', left: 'center' }, tooltip: { trigger: 'item' },
        legend: { orient: 'vertical', left: 'left' },
        series: [{ type: 'pie', radius: '50%', data: (overview.moduleUsageDistribution || []).map((item) => ({ name: isEnglish ? moduleLabels[item.key] || item.key : item.key, value: item.value })) }],
      },
      {
        title: { text: isEnglish ? 'Assets by Region' : '地区资产分布', left: 'center', top: '8px' }, tooltip: { trigger: 'item' },
        series: [{ type: 'pie', radius: ['40%', '70%'], data: (overview.mainRegions || []).map((item) => ({ name: item.key, value: item.value })) }],
      },
      {
        title: { text: isEnglish ? 'Asset Growth' : '主要资产增量', left: 'center', top: '8px' }, tooltip: { trigger: 'axis' },
        legend: { type: 'scroll', bottom: 0 }, grid: { left: 48, right: 16, top: 42, bottom: 40, containLabel: true },
        xAxis: { type: 'category', boundaryGap: false, data: months }, yAxis: { type: 'value' },
        series: (overview.mainAssetGrowth || []).map((item) => ({ name: item.key, type: 'line', data: item.values || [] })),
      },
    ]
    charts.forEach((chart, index) => chart?.setOption(options[index]))
    const resize = () => charts.forEach((chart) => chart?.resize())
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      charts.forEach((chart) => chart?.dispose())
    }
  }, [isEnglish, overview, refs])

  return <div className='data_right_box'>
    {[4, 5, 6].map((index) => <div className='data_right_chart_item' id={`rightChart${index - 3}`} key={index}>
      <div ref={refs[index - 4]} id={`item_chart_Box_${index}`} className='chart_item_box' />
      <div className='chart_border_top' /><div className='chart_border_bottom' /><div className='chart_border_left' /><div className='chart_border_right' />
    </div>)}
  </div>
}

export default RightCom
