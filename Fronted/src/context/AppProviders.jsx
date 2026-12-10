import { AuthProvider } from './AuthContext.jsx';
import { CartProvider } from './CartContext.jsx';
import { ProductProvider } from './ProductContext.jsx';
import { ToastProvider } from './ToastContext.jsx';
import { WhatsAppProvider } from './WhatsAppContext.jsx';

function AppProviders({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <ProductProvider>
          <CartProvider>
            <WhatsAppProvider>{children}</WhatsAppProvider>
          </CartProvider>
        </ProductProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default AppProviders;
