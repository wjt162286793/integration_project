import React,{ useEffect } from 'react'
import { Col, Row  } from 'antd';
import * as echarts from '../chart/charts';
import { useUiLocale } from '@/hooks/useUiLocale'





const option1 = {
    title:{
        text:'上周数字资产日增量',
        left:'center'
    },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: [
    {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisTick: {
        alignWithLabel: true
      }
    }
  ],
  yAxis: [
    {
      type: 'value'
    }
  ],
  series: [
    {
      name: '增长量',
      type: 'bar',
      barWidth: '60%',
      data: [100, 130, 80, 220, 140, 20, 30]
    }
  ]
};
const option2 = {
    title:{
        text:'上周数据看板访问量',
        left:'center'
    },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: [
    {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisTick: {
        alignWithLabel: true
      }
    }
  ],
  yAxis: [
    {
      type: 'value'
    }
  ],
  series: [
    {
      name: '增长量',
      type: 'bar',
      barWidth: '60%',
      data: [4426, 3467, 2468, 5430, 4740, 2620, 3130]
    }
  ]
};
const option3 = {
    title:{
        text:'上周模型日增量',
        left:'center'
    },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: [
    {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisTick: {
        alignWithLabel: true
      }
    }
  ],
  yAxis: [
    {
      type: 'value'
    }
  ],
  series: [
    {
      name: '增长量',
      type: 'bar',
      barWidth: '60%',
      data: [13, 21, 20, 9, 14, 1, 3]
    }
  ]
};


const ModeCom: React.FC = () => {
  const locale = useUiLocale()
  const isEnglish = locale === 'en-US'

  useEffect(() => {
    const weekdays = isEnglish
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    const titles = isEnglish
      ? ['Digital Asset Growth Last Week', 'Dashboard Visits Last Week', 'Model Growth Last Week']
      : ['上周数字资产日增量', '上周数据看板访问量', '上周模型日增量']
    const localizedOptions = [option1, option2, option3].map((option, index) => ({
      ...option,
      title: { ...option.title, text: titles[index] },
      xAxis: option.xAxis.map((axis) => ({ ...axis, data: weekdays })),
      series: option.series.map((item) => ({ ...item, name: isEnglish ? 'Growth' : '增长量' })),
    }))
    const charts = localizedOptions.map((option, index) => {
      const chart = echarts.init(document.getElementById('chartBox_' + (index + 1)))
      chart.setOption(option)
      return chart
    })
    const observer = new ResizeObserver(() => charts.forEach(chart => chart.resize()))
    charts.forEach(chart => observer.observe(chart.getDom()))
    return () => {
      observer.disconnect()
      charts.forEach(chart => chart.dispose())
    }
  }, [isEnglish])

    return (
      <div className='modeBox'>
      <h4>{isEnglish ? 'Application Modules' : '应用模块'}</h4>
      <Row>
      <Col span={8}>
      <div className='colContent'>
        <h5>{isEnglish ? 'Digital Assets' : '数字资产'}</h5>
        <p className='desc'>{isEnglish
          ? 'Digital assets are data resources owned or controlled by an organization that can generate economic value. Processing such as cleansing, analysis, and modeling turns raw data into measurable, tradable assets.'
          : '数字资产是指企业或组织拥有或控制的、能够带来经济利益的数据资源。它通过专业化处理（如清洗、分析、建模）将原始数据转化为可量化、可交易的价值形态。'}</p>
        <div id='chartBox_1' className='workbranch_chartBox'></div>
      </div>
      </Col>
      <Col span={8}>
      <div className='colContent'>
        <h5>{isEnglish ? 'Analytics' : '数据看板'}</h5>
        <p className='desc'>{isEnglish
          ? 'An analytics dashboard visualizes data relationships, trends, and patterns to make information easier to understand and support decision-making.'
          : '数据看板是通过图形化手段展示数据关系、趋势和模式的工具，旨在降低理解门槛，辅助决策。'}</p>
        <div id='chartBox_2' className='workbranch_chartBox'></div>
      </div>
      </Col>
      <Col span={8}>
      <div className='colContent'>
      <h5>{isEnglish ? 'Model Builder' : '模型构建'}</h5>
        <p className='desc'>{isEnglish
          ? 'Model building applies mathematics, statistics, and computer science to discover patterns in large datasets and create predictive or decision-making models.'
          : '模型构建是利用数学、统计学和计算机科学方法，从海量数据中提取规律并构建预测或决策模型的过程。'}</p>
        <div id='chartBox_3' className='workbranch_chartBox'></div>
      </div>
      </Col>
    </Row>
      </div>
    )

}

export default ModeCom
