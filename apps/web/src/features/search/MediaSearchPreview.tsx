import {useEffect, useState} from 'react';
import {call} from '../../bridge';
import {Icon} from '../../shared/ui/Icons.tsx';
import type {SemanticHit} from '../../../../../packages/contracts/bridge';

export default function MediaSearchPreview({hit}: {hit: SemanticHit}) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    if (['photo', 'video'].includes(hit.kind)) {
      void call('media.preview', {id: hit.id})
        .then(result => {if (active) setSrc(`data:image/jpeg;base64,${result.base64}`);})
        .catch(() => {});
    }
    return () => {active = false;};
  }, [hit.id, hit.kind]);
  return <span className="media-search-preview">{src
    ? <img src={src} alt={hit.kind === 'video' ? 'Video frame preview' : 'Photo preview'}/>
    : <Icon name={hit.kind === 'video' ? 'video' : 'image'} size={24}/>}</span>;
}
