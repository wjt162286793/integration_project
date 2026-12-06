import React, { useEffect, useState } from 'react'
import { Input, Select, Space, Button } from 'antd'

// 首先在文件顶部添加图片导入
import BTCImg from '@/assets/img/BTC.png';
import ETHImg from '@/assets/img/ETH.png';
import bestPriceSvg from '@/assets/svg/bestPrice.svg'
import cnySvg from '@/assets/svg/cny.svg'
import getusdtSvg from '@/assets/svg/getusdt.svg'
import CNYImg from '@/assets/img/CNY.png'
import USDImg from '@/assets/img/USD.png'

import { Decimal } from 'decimal.js';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import { createBuyApi, marketRatesApi } from '@/api'
import { message } from 'antd'

import HistoryCom from './historyCom'
const Index: React.FC = () => {
    const isSubAppFlag = window.__POWERED_BY_WUJIE__
    const navigate = useNavigate()

    const reduxData = useAppSelector(state => state)
    const disPatch = useAppDispatch()

    const [messageApi, contextHolder] = message.useMessage();

    const num_options = [
        {
            label: 'BTC',
            value: 'BTC',
            img: <img src={BTCImg} alt="BTC" style={{ width: '14px', height: '14px' }} />
        },
        {
            label: 'ETH',
            value: 'ETH',
            img: <img src={ETHImg} alt="ETH" style={{ width: '14px', height: '14px' }} />
        },
    ];

    const entiry_options = [
        {
            label: 'CNY',
            value: 'CNY',
            img: <img src={CNYImg} alt="BTC" style={{ width: '14px', height: '14px' }} />
        },
        {
            label: 'USD',
            value: 'USD',
            img: <img src={USDImg} alt="ETH" style={{ width: '14px', height: '14px' }} />
        },
    ]


    const [rateList, setRateList] = useState<{ from: string; to: string; rateValue: string }[]>([])
    const [submitting, setSubmitting] = useState(false)

    const [doneType, setDoneType] = useState('buy')
    const changeDoneType = (type: string) => {
        setDoneType(type)
    }


    const [buy_value_1, setBuyValue1] = useState('CNY')
    const handleChange1 = (value: string) => {
        setBuyValue1(value)

    };
    const [buy_value_2, setBuyValue2] = useState('BTC')
    const handleChange2 = (value: string) => {
        setBuyValue2(value)
    };

    const [buy_send, setBuySend] = useState('')

    const inputChange1 = (val: string) => {
        setBuySend(val)
        if (val) {
            let rate = rateList.find(item => item.from === buy_value_1 && item.to === buy_value_2)
            if (rate) {
                let value = getValueHandler(val, rate.rateValue)
                setBuyGet(value)
            }
        } else {
            setBuyGet('')
        }
    }

    const [buy_get, setBuyGet] = useState('')
    const inputChange2 = (val: string) => {
        setBuyGet(val)
        if (val) {
            let rate = rateList.find(item => item.from === buy_value_2 && item.to === buy_value_1)
            if (rate) {
                let value = getValueHandler(val, rate.rateValue)
                setBuySend(value)
            }
        } else {
            setBuySend('')
        }
    }


    useEffect(() => {
        inputChange1('')
        inputChange2('')
    }, [buy_value_1, buy_value_2])



    const [sell_value_1, setSellValue1] = useState('BTC')
    const handleChange3 = (value: string) => {
        setSellValue1(value)

    };
    const [sell_value_2, setSellValue2] = useState('CNY')
    const handleChange4 = (value: string) => {
        setSellValue2(value)
    };

    const [sell_send, setSellSend] = useState('0')

    const inputChange3 = (val: string) => {
        setSellSend(val)
        if (val) {
            let rate = rateList.find(item => item.from === sell_value_1 && item.to === sell_value_2)
            if (rate) {
                let value = getValueHandler(val, rate.rateValue)
                setSellGet(value)
            }
        } else {
            setSellGet('')
        }
    }

    const [sell_get, setSellGet] = useState('0')
    const inputChange4 = (val: string) => {
        setSellGet(val)
        if (val) {
            let rate = rateList.find(item => item.from === sell_value_2 && item.to === sell_value_1)
            if (rate) {
                let value = getValueHandler(val, rate.rateValue)
                setSellSend(value)
            }
        } else {
            setSellSend('')
        }
    }


    useEffect(() => {
        inputChange1('')
        inputChange2('')
    }, [buy_value_1, buy_value_2])

    useEffect(() => {
        marketRatesApi().then((res: any) => {
            if (res?.code === 200) {
                setRateList((res.data || []).map((item: any) => ({ ...item, rateValue: String(item.rate) })))
            } else messageApi.error(res?.msg || '参考汇率加载失败')
        }).catch(() => messageApi.error('参考汇率加载失败'))
    }, [])

    useEffect(() => {
        inputChange3('')
        inputChange4('')
    }, [sell_value_1, sell_value_2])

    useEffect(() => {
        inputChange1('')
        inputChange2('')
        inputChange3('')
        inputChange4('')
        setBuyValue1('CNY')
        setBuyValue2('BTC')
        setSellValue1('BTC')
        setSellValue2('CNY')
    }, [doneType])



    const getValueHandler = (value1: string, value2: string) => {
        const result = new Decimal(value1).times(new Decimal(value2));

        //这里保留6位小数
        return result.toDecimalPlaces(6).toString()
    }

    const estimateHandler = (value: string): boolean => {
        // 检查值是否为空字符串（含仅空格情况）
        if (value.trim() === '') return false;

        try {
            // 使用Decimal进行精确数值解析
            const numericValue = new Decimal(value);

            // 检查是否为有效数字且严格大于0
            return numericValue.greaterThan(0);
        } catch (e) {
            // 解析失败时返回false
            return false;
        }
    }
    const coinDisabledHandler = () => {
        const hasRate = doneType === 'buy'
            ? rateList.some(item => item.from === buy_value_2 && item.to === buy_value_1)
            : rateList.some(item => item.from === sell_value_1 && item.to === sell_value_2)
        if (doneType === 'buy') {
            const fiatAmount = Number(buy_send)
            if (hasRate && estimateHandler(buy_send) && estimateHandler(buy_get) && fiatAmount >= 10 && fiatAmount <= 5_000_000) {
                return false
            } else {
                return true
            }
        } else {
            const fiatAmount = Number(sell_get)
            if (hasRate && estimateHandler(sell_send) && estimateHandler(sell_get) && fiatAmount >= 10 && fiatAmount <= 5_000_000) {
                return false
            } else {
                return true
            }
        }
    }

    const toPayHandler = () => {
        let postData = null
        if (doneType === 'buy') {
            postData = {
                pay_type: doneType,
                to_type: buy_value_1,
                to_value: buy_send,
                get_type: buy_value_2,
                get_value: buy_get
            }
        } else {
            postData = {
                pay_type: doneType,
                to_type: sell_value_1,
                to_value: sell_send,
                get_type: sell_value_2,
                get_value: sell_get
            }
        }
        setSubmitting(true)
        createBuyApi(postData).then(res => {
            if (res.code === 200 && res.id) {
                navigate(`/home/buyCoin/fast/payMethod?pay_id=${res.id}`)
            } else messageApi.error(res.msg || '创建失败，请重试')
        }).catch(() => messageApi.error('创建失败，请检查网络后重试'))
            .finally(() => setSubmitting(false))

    }
    const toLogin = () => {
        disPatch({ type: 'setLoginModalFlag', data: true })
    }
    const referenceRate = doneType === 'buy'
        ? rateList.find(item => item.from === buy_value_2 && item.to === buy_value_1)
        : rateList.find(item => item.from === sell_value_1 && item.to === sell_value_2)
    const referenceFrom = doneType === 'buy' ? buy_value_2 : sell_value_1
    const referenceTo = doneType === 'buy' ? buy_value_1 : sell_value_2

    return (
        <>
            {contextHolder}
            <div className='fastDom'>
                <div className='leftTips'>
                    <p className='bigTips'>C2C快捷交易</p>
                    <p className='bigTips'> 使用CNY购买</p>
                    <p className='bigTips'>USDT</p>
                    <p className='smallTips'>快捷交易为您自动匹配当前 C2C 市场购买 USDT 的最优价格之选。</p>
                </div>
                <div className='doneDom'>
                    <div className='done-dom'>
                        <div className='radioTitle'>
                            <div className='buy' onClick={() => changeDoneType('buy')} style={{ background: doneType === 'buy' ? '#fff' : '#eee' }}>
                                购买
                            </div>
                            <div className='sell' onClick={() => changeDoneType('sell')} style={{ background: doneType === 'sell' ? '#fff' : '#eee' }}>
                                出售
                            </div>
                            {
                                doneType === 'buy' ? <div className="triangle-left"></div> : <div className="triangle-right"></div>
                            }


                        </div>
                        {
                            doneType === 'buy' ? (
                                <div className='buyBox'>
                                    <div className='inputBox'>
                                        <span className='inputTitle'>我要支付</span>
                                        <div className='inputControl'>
                                            <Input className='inputItem' value={buy_send} onChange={(e) => inputChange1(e.target.value)} placeholder='0' />
                                            <div className='selectItem'>
                                                <Select
                                                    style={{ width: '120px' }}
                                                    value={buy_value_1}
                                                    onChange={handleChange1}
                                                    options={entiry_options}
                                                    optionRender={(option) => (
                                                        <Space>
                                                            {option.data.img}
                                                            <span>{option.data.label}</span>
                                                        </Space>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    <span className='tipsTitle'>模拟结算金额需为 10 - 5,000,000 {buy_value_1}</span>
                                    </div>
                                    <div className='inputBox'>
                                        <span className='inputTitle'>我将收到</span>
                                        <div className='inputControl'>
                                            <Input className='inputItem' value={buy_get} onChange={(e) => inputChange2(e.target.value)} placeholder='0' />
                                            <div className='selectItem'>
                                                <Select
                                                    style={{ width: '120px' }}
                                                    value={buy_value_2}
                                                    onChange={handleChange2}
                                                    options={num_options}
                                                    optionRender={(option) => (
                                                        <Space>
                                                            {option.data.img}
                                                            <span>{option.data.label}</span>
                                                        </Space>
                                                    )}
                                                />
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            ) : (<div className='sellBox'>
                                <div className='inputBox'>
                                    <span className='inputTitle'>我要出售</span>
                                    <div className='inputControl'>
                                        <Input className='inputItem' value={sell_send} onChange={(e) => inputChange3(e.target.value)} placeholder='0' />
                                        <div className='selectItem'>
                                            <Select
                                                style={{ width: '120px' }}
                                                value={sell_value_1}
                                                onChange={handleChange3}
                                                options={num_options}
                                                optionRender={(option) => (
                                                    <Space>
                                                        {option.data.img}
                                                        <span>{option.data.label}</span>
                                                    </Space>
                                                )}
                                            />
                                        </div>
                                    </div>
                                    <span className='tipsTitle'>到账金额需为 10 - 5,000,000 {sell_value_2}，仅使用演示余额</span>
                                </div>
                                <div className='inputBox'>
                                    <span className='inputTitle'>我将收到</span>
                                    <div className='inputControl'>
                                        <Input className='inputItem' value={sell_get} onChange={(e) => inputChange4(e.target.value)} placeholder='0' />
                                        <div className='selectItem'>
                                            <Select
                                                style={{ width: '120px' }}
                                                value={sell_value_2}
                                                onChange={handleChange4}
                                                options={entiry_options}
                                                optionRender={(option) => (
                                                    <Space>
                                                        {option.data.img}
                                                        <span>{option.data.label}</span>
                                                    </Space>
                                                )}
                                            />
                                        </div>
                                    </div>

                                </div>
                            </div>)
                        }

                        <p className='priceTips'>
                            {
                                doneType === 'buy' ? (
                                    <span>
                                        {referenceRate ? `模拟参考汇率 1 ${referenceFrom} ≈ ${Number(referenceRate.rateValue).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${referenceTo}` : '模拟参考汇率加载中'}
                                    </span>
                                ) : (
                                    <span>
                                        {referenceRate ? `模拟参考汇率 1 ${referenceFrom} ≈ ${Number(referenceRate.rateValue).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${referenceTo}` : '模拟参考汇率加载中'}
                                    </span>
                                )
                            }
                        </p>
                        {
                            !isSubAppFlag && 
                               (reduxData.userInfoHandler.token ? (<Button className='coinBtn' type="primary" disabled={coinDisabledHandler()} loading={submitting} onClick={toPayHandler}>选择付款方式</Button>) : (<Button className='coinBtn' type='primary' onClick={toLogin}>请先登录</Button>))
                            }

                    
                        {
                            isSubAppFlag && (
                                <Button className='coinBtn' type="primary" disabled={coinDisabledHandler()} loading={submitting} onClick={toPayHandler}>选择付款方式</Button>
                            )
                        }



                    </div>
                </div>
            </div>
            {
               (isSubAppFlag || reduxData.userInfoHandler.token) && (<HistoryCom></HistoryCom>)
            }

            <div className='tipDom'>
                <h4>如何在快捷交易使用CNY购买USDT</h4>
                <ul className='tipList'>
                    <li className='tipItem'>
                        <img src={bestPriceSvg} alt="" />
                        <h5>快速匹配 USDT 最优价格之选</h5>
                        <p>选择 USDT 和 CNY ,并输入金额,C2C</p>
                        <p>快捷交易将自动匹配价格最优的委托单。</p>
                    </li>
                    <li className='tipItem'>
                        <img src={cnySvg} alt="" />
                        <h5>使用 CNY 付款</h5>
                        <p>选择您首选的USDT委托单,并在规定时间</p>
                        <p>内完成付款。</p>
                    </li>
                    <li className='tipItem'>
                        <img src={getusdtSvg} alt="" />
                        <h5>接受 USDT</h5>
                        <p>卖家确认收到付款后,您购买的USDT将</p>
                        <p>被转入您的账户。</p>
                    </li>
                </ul>
            </div>
            <div className='moreDom'>

            </div>
        </>

    )
}

export default Index
