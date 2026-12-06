import React , {useState,useEffect} from 'react'
import { Modal, Row, Col, Tabs } from 'antd';
import blockImg1 from '@/assets/img/blockImg1.png'
import blockImg2 from '@/assets/img/blockImg2.png'
import blockImg3 from '@/assets/img/blockImg3.png'
import blockImg4 from '@/assets/img/blockImg4.png'
import './index.less'
import { Outlet , useNavigate, useLocation} from 'react-router-dom';

const items = [
  {
    key: 'buyList',
    label: '购买',
  },
  {
    key: 'sellList',
    label: '出售',
  },
  {
    key: 'betList',
    label: '盘口模式',
  },
];


const Index: React.FC = () => {

    const location = useLocation();
    const navigate = useNavigate();
    const [loadChild, setLoadChild] = useState(false)

    const [activeKey,setActiveKey] = useState('buyList');
    const [infoCard, setInfoCard] = useState<number | null>(null)
    const onChange = (key:string)=>{
        setActiveKey(key)
        navigate(`/home/buyCoin/blockTrade/${key}`)
    }

useEffect(()=> {
        setLoadChild(true)
    }, [])

    useEffect(()=>{
        if (!loadChild) return
        const current = location.pathname.split('/').pop()
        if (current === 'buyList' || current === 'sellList' || current === 'betList') setActiveKey(current)
        else navigate('/home/buyCoin/blockTrade/buyList', { replace: true })
    },[loadChild, location.pathname, navigate])

    const guidance = [
        '演示商家报价、成交率和库存由后台随机生成。下单后会进入模拟支付流程，不会转账给真实商家。',
        '演示账户资产只用于体验交易页面；请勿向页面展示的二维码或账户信息转账。',
        '选择买入或出售，输入数量后创建模拟委托；订单状态可在现有支付详情和历史列表中查看。',
        '认证商家申请入口仅作产品说明展示，当前演示环境不会收集或提交商家资料。'
    ]


    return (
        <div>
            <p className='tipP'>演示买卖数字货币</p>
            <Row className='imgList'>
                <Col span={6} className='colItem'>
                    <img src={blockImg1} alt="" />
                    <p className='itemP'>警惕C2C诈骗,守护账户安全</p>
                    <p className='moreP' role="button" tabIndex={0} onClick={() => setInfoCard(0)}>了解更多</p>
                </Col>
                <Col span={6} className='colItem'>
                    <img src={blockImg2} alt="" />
                    <p className='itemP'>买币立享赚币收益</p>
                    <p className='moreP' role="button" tabIndex={0} onClick={() => setInfoCard(1)}>了解更多</p>
                </Col>
                <Col span={6} className='colItem'>
                    <img src={blockImg3} alt="" />
                    <p className='itemP'>如何使用C2C买币/卖币</p>
                    <p className='moreP' role="button" tabIndex={0} onClick={() => setInfoCard(2)}>了解更多</p>
                </Col>
                <Col span={6} className='colItem'>
                    <img src={blockImg4} alt="" />
                    <p className='itemP'>欧易认证商家申请方式</p>
                    <p className='moreP' role="button" tabIndex={0} onClick={() => setInfoCard(3)}>了解更多</p>
                </Col>
            </Row>

            <div className='content'>
             <Tabs activeKey={activeKey} items={items} onChange={onChange} />
            </div>
            {
                loadChild && (
                   <Outlet />
                )
            }
            <Modal open={infoCard !== null} title="演示交易说明" footer={null} onCancel={() => setInfoCard(null)}>
                <p>{infoCard === null ? '' : guidance[infoCard]}</p>
            </Modal>
        </div>
    )
}

export default Index
