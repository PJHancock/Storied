import type {ReactNode} from 'react';
import {Icon, type IconName} from './Icons';
import SettingsInfo from './SettingsInfo';

type Props = {
  icon: IconName;
  title: string;
  detail: string;
  control?: ReactNode;
  info?: {id:string; title:string; content:ReactNode};
  onPress?: () => void;
  expanded?: boolean;
  detailID?: string;
  disabled?: boolean;
};

export default function SettingsOptionRow({icon,title,detail,control,info,onPress,expanded,detailID,disabled}:Props){
  if(onPress)return <button type="button" className="settings-feature-row settings-option-row settings-option-row--disclosure" aria-expanded={expanded} aria-controls={expanded?detailID:undefined} disabled={disabled} onClick={onPress}>
    <span className="settings-option-icon"><Icon name={icon} size={26}/></span><span className="settings-option-copy"><strong>{title}</strong><small>{detail}</small></span>
    <span className="settings-option-chevron"><Icon name="chevron-right" size={20}/></span>
  </button>;

  return <div className="settings-feature-row settings-option-row">
    <span className="settings-option-icon"><Icon name={icon} size={26}/></span>
    <span className="settings-option-copy"><strong>{title}</strong><small>{detail}</small></span>
    {control??<span className="settings-option-control-space" aria-hidden="true"/>}
    {info&&<SettingsInfo id={info.id} title={info.title}>{info.content}</SettingsInfo>}
  </div>;
}
