import { useEffect, useMemo, useState } from 'react';
import api from '../api.js';
import { WhatsAppContext } from '../utils/whatsapp.js';

const fallbackConfig = {
  enabled: false,
  phoneNumber: '',
  defaultMessage: 'Hi! I have a question about your store.',
  buttonLabel: 'Chat on WhatsApp',
};

export function WhatsAppProvider({ children }) {
  const [config, setConfig] = useState(fallbackConfig);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/whatsapp')
      .then((res) => {
        if (!active || !res?.data?.config) return;
        setConfig({ ...fallbackConfig, ...res.data.config });
      })
      .catch(() => {
        // Keep disabled fallback if config cannot be fetched
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ config, loaded }), [config, loaded]);

  return <WhatsAppContext.Provider value={value}>{children}</WhatsAppContext.Provider>;
}
