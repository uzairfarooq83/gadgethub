import { useEffect } from 'react';
export default function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} | GadgetHub` : 'GadgetHub – Everything Tech. One Hub.'; }, [title]);
}
