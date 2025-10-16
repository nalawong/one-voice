import { Button } from '@/components/ui/button';
import { GenerationHistoryComponent } from '@/components/generation-history';
import { mockHistory } from '@/lib/mock-data';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function HistoryPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Voice Masking
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Generation History</h1>
        <p className="text-muted-foreground mt-2">
          Complete history of all voice masking generations
        </p>
      </div>

      <GenerationHistoryComponent history={mockHistory} showAll={true} />
    </div>
  );
}
