import CartContents from '../../components/cart/CartContents';
import Seo from '../../components/Seo';

export default function Cart() {
  return (
    <section className="store-cart-page">
      <Seo title="Giỏ hàng" />
      <CartContents />
    </section>
  );
}
