import Field from '../../components/ui/Field';

export default function ShippingFields({ shipping, user }) {
  return (
    <>
      <Field name="email" maxLength={191} label="Email" type="email" autoComplete="email" defaultValue={shipping.email ?? user?.email} placeholder="ban@example.com" />
      <h2>Giao hàng</h2>
      <div className="gl-two">
        <Field name="name" maxLength={191} label="Họ và tên" autoComplete="name" defaultValue={shipping.name ?? user?.fullName} minLength={2} pattern=".*\S.*" />
        <Field name="phone" defaultValue={shipping.phone} label="Số điện thoại" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx"
          onInput={(e) => {
            const input = e.currentTarget;
            input.value = input.value.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
          }}
          pattern="0[0-9]{9}" title="10 chữ số, bắt đầu bằng 0" />
      </div>
      <Field name="address" maxLength={140} defaultValue={shipping.address} label="Số nhà, tên đường" autoComplete="address-line1" minLength={3} pattern=".*\S.*" />
      <div className="gl-two">
        <Field name="ward" maxLength={49} defaultValue={shipping.ward} label="Phường / Xã" autoComplete="address-level2" pattern=".*\S.*" />
        <Field name="city" maxLength={191} defaultValue={shipping.city} label="Tỉnh / Thành phố" autoComplete="address-level1" pattern=".*\S.*" />
      </div>
    </>
  );
}
