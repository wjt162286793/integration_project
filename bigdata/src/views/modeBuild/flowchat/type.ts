export interface NodeStatus {
  id: string
  status: 'default' | 'success' | 'failed' | 'running'
  label?: string
  desc?: string
  color?: string
  customFields?: Record<string, string>
}
export interface dataInfoItemType{
  id:string;
  data:{
    label:string;
    desc:string;
    status:string | null;
    [propName:string]:unknown
  }
}

export type FunFromUseState = React.Dispatch<React.SetStateAction<Node | null>>
