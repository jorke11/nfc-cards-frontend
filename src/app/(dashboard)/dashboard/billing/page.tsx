'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, CreditCard, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api';
import { Plan, Subscription } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<Subscription['status'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: 'Pending authorization', variant: 'secondary' },
  authorized: { label: 'Active', variant: 'default' },
  paused: { label: 'Paused', variant: 'outline' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
};

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency, maximumFractionDigits: 0 }).format(price);
}

export default function BillingPage() {
  const [checkoutLoadingPlanId, setCheckoutLoadingPlanId] = useState<string | null>(null);

  const { data: plans, isLoading: isLoadingPlans } = useQuery<Plan[]>({
    queryKey: ['subscription-plans'],
    queryFn: async () => (await apiClient.subscriptions.getPlans()).data,
  });

  const { data: subscription, isLoading: isLoadingSubscription } = useQuery<Subscription | null>({
    queryKey: ['my-subscription'],
    queryFn: async () => (await apiClient.subscriptions.getMySubscription()).data,
  });

  const handleSubscribe = async (planId: string) => {
    setCheckoutLoadingPlanId(planId);
    try {
      const { data } = await apiClient.subscriptions.createCheckout(planId);
      if (data.initPoint) {
        window.location.href = data.initPoint;
      } else {
        toast.error('Could not start checkout');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to start checkout');
    } finally {
      setCheckoutLoadingPlanId(null);
    }
  };

  const isLoading = isLoadingPlans || isLoadingSubscription;
  const activePlanId = subscription && subscription.status !== 'cancelled' ? subscription.planId : null;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing</h1>
        <p className="text-gray-500 mt-2">Manage your subscription plan</p>
      </div>

      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              Current Subscription
              <Badge variant={STATUS_LABELS[subscription.status].variant}>
                {STATUS_LABELS[subscription.status].label}
              </Badge>
            </CardTitle>
            <CardDescription>Plan: {subscription.planId}</CardDescription>
          </CardHeader>
          {subscription.status === 'pending' && subscription.initPoint && (
            <CardContent>
              <Button asChild>
                <a href={subscription.initPoint}>Complete authorization</a>
              </Button>
            </CardContent>
          )}
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(plans || []).map((plan) => (
            <Card key={plan.id} className={activePlanId === plan.id ? 'border-primary' : ''}>
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-3xl font-bold">
                  {formatPrice(plan.price, plan.currency)}
                  <span className="text-sm font-normal text-gray-500">
                    {' '}/ {plan.frequency > 1 ? `${plan.frequency} ` : ''}
                    {plan.frequencyType === 'months' ? 'month' : 'day'}
                    {plan.frequency > 1 ? 's' : ''}
                  </span>
                </p>
                {activePlanId === plan.id ? (
                  <Button disabled className="w-full">
                    <Check className="h-4 w-4 mr-2" /> Current Plan
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={checkoutLoadingPlanId === plan.id}
                  >
                    {checkoutLoadingPlanId === plan.id ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4 mr-2" />
                    )}
                    Subscribe
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
