import type { Overview } from '@/api'
import React, { useEffect, useRef } from 'react'
import * as echarts from './charts'

const LeftCom: React.FC<{ overview: Overview }> = ({ overview }) => {
  const refs = useRef(Array.from({ length: 3 }, () => React.createRef<HTMLDivElement>())).current

  useEffect(() => {
    const charts = refs.map((ref) => ref.current ? echarts.init(ref.current, 'dark') : null)
    const options = [
      {
        title: { text: '日用户量统计', left: 'center', top: '8px' },
        grid: { left: 48, right: 16, top: 42, bottom: 32, containLabel: true },
        xAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] },
        yAxis: { type: 'value' },
        series: [{ data: overview.dailyUserValues || [], type: 'line', smooth: true, areaStyle: { opacity: 0.15 } }],
      },
      {
        title: { text: '应用领域占比', left: 'center', top: '8px' },
        tooltip: { trigger: 'item' }, legend: { orient: 'vertical', right: '5%', top: 'center' },
        series: [{ type: 'pie', radius: ['40%', '70%'], data: (overview.applicationDomainDistribution || []).map((item) => ({ name: item.key, value: item.value })) }],
      },
      {
        title: { text: '主要区域', left: 'center', top: '8px' },
        grid: { left: 48, right: 16, top: 42, bottom: 32, containLabel: true },
        xAxis: { type: 'category', data: (overview.mainRegions || []).map((item) => item.key) },
        yAxis: { type: 'value' },
        series: [{ data: (overview.mainRegions || []).map((item) => item.value), type: 'bar' }],
      },
    ]
    charts.forEach((chart, index) => chart?.setOption(options[index]))
    const resize = () => charts.forEach((chart) => chart?.resize())
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      charts.forEach((chart) => chart?.dispose())
    }
  }, [overview, refs])

  return <div className='data_left_box'>
    {[1, 2, 3].map((index) => <div className='data_left_chart_item' id={`leftChart${index}`} key={index}>
      <div ref={refs[index - 1]} className='chart_item_box' />
      <div className='chart_border_top' /><div className='chart_border_bottom' /><div className='chart_border_left' /><div className='chart_border_right' />
    </div>)}
  </div>
}

export default LeftCom
