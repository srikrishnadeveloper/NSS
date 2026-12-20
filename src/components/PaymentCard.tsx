import React, { useState } from 'react';
import { CreditCard, Wallet, Smartphone, CheckCircle2, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { markStudentPaymentPaid } from '@/lib/demo-store';

interface PaymentCardProps {
  childName: string;
  studentId?: string;
  pendingFees?: number;
  onPaymentRecorded?: () => void;
}

const paymentMethods = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'bank', label: 'Bank', icon: Landmark },
] as const;

const PaymentCard = ({ childName, studentId, pendingFees = 0, onPaymentRecorded }: PaymentCardProps) => {
  const [selectedMethod, setSelectedMethod] = useState<(typeof paymentMethods)[number]['id']>('upi');
  const [isRecording, setIsRecording] = useState(false);
  const { toast } = useToast();

  const handleRecordPayment = async () => {
    setIsRecording(true);
    await new Promise(resolve => setTimeout(resolve, 350));
    const methodLabel = paymentMethods.find(method => method.id === selectedMethod)?.label || 'UPI';
    const updated = markStudentPaymentPaid(childName, `Demo ${methodLabel} payment`, studentId);
    setIsRecording(false);

    if (!updated) {
      toast({
        variant: 'destructive',
        title: 'No payable demo invoice',
        description: 'This child does not have an unpaid browser-demo invoice.',
      });
      return;
    }

    toast({
      title: 'Demo payment recorded',
      description: `${updated.amount} is now marked paid in the shared browser ledger.`,
    });
    onPaymentRecorded?.();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <Wallet className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-lg font-bold text-foreground">Fee payment</h2>
            <p className="text-sm text-muted-foreground">Fees and payment status for {childName}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        {pendingFees > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-amber-900">Payment due</h3>
                <p className="text-sm text-amber-700">Outstanding term fee</p>
              </div>
              <div className="text-2xl font-bold tracking-tight text-amber-900">
                {'$' + pendingFees}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="h-5 w-5 flex-none text-emerald-600" />
            <div>
              <h3 className="font-semibold text-emerald-900">No payment due</h3>
              <p className="text-sm text-emerald-700">The current browser-demo fee record is paid.</p>
            </div>
          </div>
        )}

        {pendingFees > 0 && (
          <div>
            <h3 className="mb-3 font-semibold text-foreground">Payment method</h3>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
              {paymentMethods.map(method => {
                const Icon = method.icon;
                const selected = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {method.label}
                  </button>
                );
              })}
            </div>

            <Button
              onClick={handleRecordPayment}
              disabled={isRecording}
              className="mt-3 h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isRecording ? 'Recording payment…' : `Record demo payment of $${pendingFees}`}
            </Button>
          </div>
        )}

        <div className="border-t border-border pt-3 text-center">
          <p className="text-xs leading-5 text-muted-foreground">
            Demo payments update the shared browser ledger only. No real money moves and no external payment provider is contacted.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentCard;
