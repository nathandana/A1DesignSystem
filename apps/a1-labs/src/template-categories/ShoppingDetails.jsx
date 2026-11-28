import { useState } from 'react'
import {
  Accordion, Button, ChoiceGroup, Dialog, Divider, Figure, Grid,
  Heading, IconButton, Link, PageLayout, Paragraph, Section, Stack, TopHeader,
} from '@gtivr4/a1-design-system-react'

const colors = [
  { label: 'Navy', swatch: '#444b55' },
  { label: 'Black', swatch: '#302f2d' },
  { label: 'Khaki', swatch: '#796b55' },
  { label: 'Charcoal', swatch: '#575853' },
].map(option => ({ ...option, value: option.label }))

const lengths = { 30: [30], 32: [30, 32], 34: [30, 32, 34], 36: [30, 32, 34], 38: [30, 32], 40: [30] }
const fulfillment = [
  { label: 'Pickup', icon: 'storefront' },
  { label: 'Delivery', icon: 'shopping_bag' },
  { label: 'Shipping', icon: 'local_shipping' },
].map(option => ({ ...option, value: option.label }))
const unitPrice = 34.99
const product = 'Men’s straight-leg trail pants'

function ProductGallery({ color }) {
  const [photo, setPhoto] = useState(0)
  const [zoom, setZoom] = useState(false)
  const slug = color.toLowerCase().replaceAll(' ', '-')
  const src = index => `/products/trail-pants/${slug}-${index}.jpg`
  const alt = `${color} trail pants, view ${photo + 1} of 4`
  return <Stack gap="sm">
    <div className="a1-shopping-photo">
      <Figure src={src(photo)} alt={alt} aspectRatio="1:1" radius="md" />
      <IconButton icon="open_in_full" label="Enlarge product photo" variant="secondary" onClick={() => setZoom(true)} />
    </div>
    <Grid columns={4} gap="sm">
      {[0, 1, 2, 3].map(index => <button key={index} type="button" className="a1-shopping-thumb"
        aria-label={`View product photo ${index + 1}`} aria-pressed={photo === index} onClick={() => setPhoto(index)}>
        <img src={src(index)} alt="" />
      </button>)}
    </Grid>
    <Dialog title={alt} size="lg" open={zoom} onClose={() => setZoom(false)}>
      <Figure src={src(photo)} alt={alt} />
    </Dialog>
  </Stack>
}

export function ShoppingDetails() {
  const [color, setColor] = useState('Khaki')
  const [waist, setWaist] = useState('36')
  const [length, setLength] = useState('30')
  const [method, setMethod] = useState('Shipping')
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const changeWaist = value => {
    setWaist(value)
    if (!lengths[value].includes(Number(length))) setLength('30')
  }
  const addToCart = () => {
    setCart(items => [...items, `${color} · ${waist} × ${length} · ${method}`])
    setCartOpen(true)
  }

  return <PageLayout className="a1-template-catalog" header={<>
    <div className="a1-shopping-strip">Northstar Outfitters · Store pickup and shipping</div>
    <TopHeader role="presentation" logo={<Heading as="span" size="sm">Northstar</Heading>} logoHref="#product" navItems={[
      { label: 'Fit and features', href: '#fit' }, { label: 'Pickup & delivery', href: '#fulfillment' },
    ]} actions={[{ label: 'Cart', icon: 'shopping_cart', badge: cart.length || undefined, onClick: () => setCartOpen(true) }]} />
  </>}>
    <Section id="product" padding="sm" contentWidth="2xl" gap="md">
      <Paragraph size="sm" color="muted">Clothing / Men’s pants</Paragraph>
      <Grid columns={{ xs: 1, md: 2 }} alignItems="start" gap="lg">
        <ProductGallery key={color} color={color} />
        <Stack gap="md">
          <Stack gap="xs">
            <Paragraph size="sm">Northstar Outfitters</Paragraph>
            <Heading as="h1" size="lg">{product} – {color} {waist}×{length}</Heading>
            <Link href="#reviews"><span aria-hidden="true">★★★★☆ </span>4.5 · 2 reviews</Link>
          </Stack>
          <Heading as="p" size="lg">${unitPrice}</Heading>
          <ChoiceGroup label={`Color · ${color}`} size="compact" hideIndicator columns={{ xs: 2, lg: 4 }}
            options={colors} value={color} onChange={setColor} />
          <ChoiceGroup label="Waist (inches)" size="compact" hideIndicator columns={{ xs: 3, lg: 6 }}
            options={Object.keys(lengths).map(value => ({ value, label: value }))}
            value={waist} onChange={changeWaist} />
          <ChoiceGroup label="Length (inches)" size="compact" hideIndicator columns={3}
            options={lengths[waist].map(size => ({ value: String(size), label: String(size) }))}
            value={length} onChange={setLength} />
          <Divider />
          <div id="fulfillment"><ChoiceGroup label="Fulfillment method" hideIndicator size="compact" columns={3}
            options={fulfillment} value={method} onChange={setMethod} /></div>
          <Button icon="shopping_cart" size="lg" onClick={addToCart}>Add to cart</Button>
        </Stack>
      </Grid>
    </Section>
    <Section id="fit" padding="md" contentWidth="xl" surface="panel" gap="md">
      <Heading as="h2" size="lg">Fit and features</Heading>
      <ul>
        <li>Regular through the seat and thigh, with a straight leg.</li>
        <li>Stretch woven nylon with a water-repellent finish.</li>
        <li>A zip pocket keeps small essentials secure on the trail.</li>
      </ul>
    </Section>
    <Section contentWidth="xl" padding="md" gap="md">
      <Heading as="h2" size="lg">Product details</Heading>
      <Accordion label="Specifications" defaultOpen><Paragraph>Midweight woven fabric, 96% nylon and 4% spandex. Button closure with a zip fly. Machine wash and tumble dry.</Paragraph></Accordion>
      <Accordion label="Shipping & returns"><Paragraph>Choose pickup, delivery or shipping when adding an item to your cart. Unworn items can be returned within 30 days.</Paragraph></Accordion>
      <Accordion label="Questions & answers"><Paragraph>Are these pants lined? This style is unlined and designed for warm weather.</Paragraph></Accordion>
      <Divider />
      <Heading id="reviews" as="h2" size="lg">Customer reviews</Heading>
      <Paragraph>4.5 out of 5 from 2 reviews</Paragraph>
      <Paragraph><strong>5 out of 5</strong> · The zip pocket held my keys securely on a long hike.</Paragraph>
      <Paragraph><strong>4 out of 5</strong> · Comfortable through the thighs. I preferred the shorter inseam.</Paragraph>
    </Section>
    <Dialog title="Your cart" open={cartOpen} onClose={() => setCartOpen(false)}>
      <Stack gap="md">
        {cart.length === 0 ? <Paragraph>Your cart is empty.</Paragraph> : <>
          <Heading as="h2" size="sm">{product}</Heading>
          <ul>{cart.map((item, index) => <li key={index}>{item}</li>)}</ul>
          <Paragraph>Subtotal · ${(cart.length * unitPrice).toFixed(2)}</Paragraph>
        </>}
        <Button onClick={() => setCartOpen(false)}>Continue shopping</Button>
      </Stack>
    </Dialog>
  </PageLayout>
}
