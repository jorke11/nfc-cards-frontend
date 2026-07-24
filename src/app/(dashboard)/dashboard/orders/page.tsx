'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { CardOrder, CardShape } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const SHAPES: { id: CardShape; label: string }[] = [
  { id: 'card', label: 'Card' },
  { id: 'square', label: 'Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'custom', label: 'Custom Upload' },
];

const STATUS_VARIANT: Record<CardOrder['status'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  paid: 'default',
  shipped: 'outline',
  cancelled: 'destructive',
};

function formatUsd(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

interface Position {
  x: number; // percentage, 0-100
  y: number; // percentage, 0-100
}

type Layout = { title: Position; subtitle: Position; image: Position };

const DEFAULT_LAYOUT: Layout = {
  title: { x: 50, y: 32 },
  subtitle: { x: 50, y: 52 },
  image: { x: 50, y: 78 },
};

function Draggable({
  pos,
  onChange,
  containerRef,
  children,
}: {
  pos: Position;
  onChange: (pos: Position) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  const dragging = useRef(false);

  const updateFromEvent = (e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    onChange({ x, y });
  };

  return (
    <div
      className="absolute cursor-move select-none touch-none"
      style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
      onPointerDown={(e) => {
        e.preventDefault();
        dragging.current = true;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (dragging.current) updateFromEvent(e);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      {children}
    </div>
  );
}

function ShapePreview({
  shape,
  color,
  title,
  subtitle,
  imageUrl,
  layout,
  onLayoutChange,
}: {
  shape: CardShape;
  color: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  layout: Layout;
  onLayoutChange: (key: keyof Layout, pos: Position) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  if (shape === 'custom') {
    return (
      <div className="w-56 h-56 rounded-lg overflow-hidden border flex items-center justify-center bg-gray-50">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="Custom design" className="w-full h-full object-cover" />
        ) : (
          <span className="text-sm text-gray-400">Upload an image</span>
        )}
      </div>
    );
  }

  const baseShapeClass =
    shape === 'card'
      ? 'w-64 h-40 rounded-xl'
      : shape === 'square'
      ? 'w-52 h-52 rounded-md'
      : shape === 'circle'
      ? 'w-52 h-52 rounded-full'
      : 'w-52 h-52'; // triangle uses clip-path below

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className={`relative shadow-md ${baseShapeClass}`}
        style={{
          backgroundColor: color || '#3b82f6',
          clipPath: shape === 'triangle' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : undefined,
        }}
      >
        <Draggable pos={layout.title} onChange={(pos) => onLayoutChange('title', pos)} containerRef={containerRef}>
          <p className="font-bold text-white drop-shadow whitespace-nowrap">{title || 'Title'}</p>
        </Draggable>

        {subtitle && (
          <Draggable pos={layout.subtitle} onChange={(pos) => onLayoutChange('subtitle', pos)} containerRef={containerRef}>
            <p className="text-sm text-white/90 drop-shadow whitespace-nowrap">{subtitle}</p>
          </Draggable>
        )}

        {imageUrl && (
          <Draggable pos={layout.image} onChange={(pos) => onLayoutChange('image', pos)} containerRef={containerRef}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Design element" className="w-14 h-14 rounded-full object-cover border-2 border-white shadow" />
          </Draggable>
        )}
      </div>
      <p className="text-xs text-gray-500 text-center">Drag the title, subtitle and image to position them</p>
    </div>
  );
}

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [shape, setShape] = useState<CardShape>('card');
  const [color, setColor] = useState('#3b82f6');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT);
  const [quantity, setQuantity] = useState(1);
  const [shippingName, setShippingName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingCountry, setShippingCountry] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');

  const { data: pricing } = useQuery<Record<CardShape, number>>({
    queryKey: ['order-pricing'],
    queryFn: async () => (await apiClient.orders.getPricing()).data,
  });

  const { data: orders, isLoading: isLoadingOrders } = useQuery<CardOrder[]>({
    queryKey: ['my-orders'],
    queryFn: async () => (await apiClient.orders.getMyOrders()).data,
  });

  const unitPrice = pricing?.[shape] ?? 0;
  const totalPrice = unitPrice * quantity;

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a JPEG, PNG, or WebP image');
      return;
    }

    setIsUploadingImage(true);
    try {
      const { data } = await apiClient.storage.getUploadUrl(file.name, file.type);
      await fetch(data.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      setImageUrl(data.fileUrl);
      toast.success('Image uploaded');
    } catch {
      toast.error('Failed to upload image');
    } finally {
      setIsUploadingImage(false);
      event.target.value = '';
    }
  };

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.orders.createOrder({
        shape,
        color: shape === 'custom' ? undefined : color,
        title: shape === 'custom' ? undefined : title,
        subtitle: shape === 'custom' ? undefined : subtitle,
        imageUrl: imageUrl || undefined,
        layout: shape === 'custom' ? undefined : layout,
        quantity,
        shippingName,
        shippingAddress,
        shippingCity,
        shippingCountry,
        shippingPhone,
      });
      return data as CardOrder;
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      if (order.initPoint) {
        window.location.href = order.initPoint;
      } else {
        toast.success('Order created');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create order');
    },
  });

  const canSubmit =
    (shape === 'custom' ? !!imageUrl : !!color) &&
    quantity > 0 &&
    shippingName &&
    shippingAddress &&
    shippingCity &&
    shippingCountry &&
    shippingPhone;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Order NFC Cards</h1>
        <p className="text-gray-500 mt-2">
          Design a physical NFC card or figure that links to your public profile
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Design</CardTitle>
          <CardDescription>Choose a shape and customize it, or upload your own design</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs value={shape} onValueChange={(value) => setShape(value as CardShape)}>
            <TabsList>
              {SHAPES.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <ShapePreview
              shape={shape}
              color={color}
              title={title}
              subtitle={subtitle}
              imageUrl={imageUrl}
              layout={layout}
              onLayoutChange={(key, pos) => setLayout((prev) => ({ ...prev, [key]: pos }))}
            />

            <div className="flex-1 w-full space-y-4">
              {shape !== 'custom' && (
                <>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 p-1" />
                  </div>
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input placeholder="Your Name" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
                  </div>
                  <div className="space-y-2">
                    <Label>Subtitle</Label>
                    <Input placeholder="Job Title" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={150} />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>{shape === 'custom' ? 'Upload your design (required)' : 'Optional background image'}</Label>
                <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} disabled={isUploadingImage} />
                {isUploadingImage && (
                  <p className="text-sm text-gray-500 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-24"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shipping Address</CardTitle>
          <CardDescription>Where should we send your NFC cards?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={shippingName} onChange={(e) => setShippingName(e.target.value)} placeholder="Jane Doe" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={shippingPhone} onChange={(e) => setShippingPhone(e.target.value)} placeholder="+57 300 000 0000" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Input value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="Street, number, apt" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>City</Label>
              <Input value={shippingCity} onChange={(e) => setShippingCity(e.target.value)} placeholder="Bogotá" />
            </div>
            <div className="space-y-2">
              <Label>Country</Label>
              <Input value={shippingCountry} onChange={(e) => setShippingCountry(e.target.value)} placeholder="Colombia" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
        <div>
          <p className="text-sm text-gray-500">Total ({quantity} unit{quantity > 1 ? 's' : ''} × {formatUsd(unitPrice)})</p>
          <p className="text-2xl font-bold">{formatUsd(totalPrice)}</p>
        </div>
        <Button
          size="lg"
          disabled={!canSubmit || createOrderMutation.isPending}
          onClick={() => createOrderMutation.mutate()}
        >
          {createOrderMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <ShoppingCart className="h-4 w-4 mr-2" />
          )}
          Checkout
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingOrders ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : orders && orders.length > 0 ? (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="flex items-center justify-between border rounded-lg p-3">
                  <div>
                    <p className="font-medium capitalize">
                      {order.shape} × {order.quantity}
                    </p>
                    <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold">{formatUsd(order.totalPrice)}</p>
                    <Badge variant={STATUS_VARIANT[order.status]}>{order.status}</Badge>
                    {order.status === 'pending' && order.initPoint && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={order.initPoint}>Pay</a>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No orders yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
