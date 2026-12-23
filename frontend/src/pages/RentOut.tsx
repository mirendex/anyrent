import { Calendar, CircleDollarSign, FileText, MessageCircle, Shield, Star } from 'lucide-react';
import { LinkButton } from '../components/ui/LinkButton';
import { Card } from '../components/ui/Card';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCityStore } from '../stores/cityStore';

const FEATURES = [
  {
    icon: CircleDollarSign,
    title: 'Earn from what you own',
    text: 'Things you rarely use can pay for themselves.',
  },
  {
    icon: Calendar,
    title: 'Calendar',
    text: 'Block the days when you need the item yourself.',
  },
  {
    icon: MessageCircle,
    title: 'Chat',
    text: 'Work out the details in the chat. Your phone number is only in the rental agreement.',
  },
  {
    icon: Shield,
    title: 'You decide',
    text: 'See the reviews of a renter before you approve a request.',
  },
  { icon: Star, title: 'No commission', text: 'The renter pays you directly.' },
  {
    icon: FileText,
    title: 'Rental agreement',
    text: 'Download it as a PDF once you approve a booking.',
  },
];

const STEPS = [
  { title: 'Create a listing', text: 'Add photos, a price, your city and the rental terms.' },
  { title: 'Answer messages', text: 'People ask about the item before they send a request.' },
  {
    title: 'Approve the request',
    text: 'Agree on when and where to meet, and download the agreement.',
  },
  {
    title: 'Hand over the item',
    text: 'Sign the agreement and take the payment and the deposit.',
  },
  {
    title: 'Confirm the return',
    text: 'Check the item, complete the rental and leave a review.',
  },
];

const QUESTIONS = [
  {
    title: 'When will my listing appear?',
    text: 'Right after you publish it.',
  },
  {
    title: 'How do I get more requests?',
    text: 'Take clear photos in daylight, set a fair price and answer messages quickly. A weekly price helps with longer rentals.',
  },
  {
    title: 'How much does it cost?',
    text: "Nothing. Listings are free, and there's no commission.",
  },
  {
    title: 'What if the item is damaged?',
    text: 'Ask for a deposit and sign the agreement. They are your main protection.',
  },
];

const RentOut = () => {
  const city = useCityStore(state => state.selectedCity);
  const title = city ? `Rent out your things in ${city.name}` : 'Rent out your things';
  const description = city
    ? `Earn money in ${city.name} from things you rarely use. Listings are free, and there's no commission.`
    : "Earn money from things you rarely use. Listings are free, and there's no commission.";
  usePageMeta({ title: `${title} | AnyRent`, description });

  return (
    <div className="page-container py-8 space-y-8 md:space-y-12 text-gray-700">
      <Card className="p-6 md:p-10 shadow-sm">
        <div className="max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{title}</h1>
          <p className="md:text-lg mb-6">{description}</p>
          <LinkButton to="/create">Create a listing</LinkButton>
        </div>
      </Card>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="flex items-start gap-3 bg-white shadow-sm p-5 md:p-6 rounded-2xl border border-gray-100"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-purple-50 text-purple-main flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="md:text-lg font-semibold text-gray-900 mb-1">{title}</h2>
              <p className="text-sm md:text-base">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <Card className="p-6 md:p-10 shadow-sm">
        <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-4">How it works</h2>
        <ol className="space-y-4">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-main flex items-center justify-center font-semibold text-sm flex-shrink-0 mt-0.5">
                {index + 1}
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <section className="grid md:grid-cols-2 gap-4 md:gap-6">
        {QUESTIONS.map(({ title, text }) => (
          <div key={title} className="bg-white shadow-sm p-6 rounded-2xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </section>

      <Card className="p-6 md:p-10 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Ready to start?</h2>
          <p>It takes a few minutes.</p>
        </div>
        <LinkButton to="/create">Create a listing</LinkButton>
      </Card>
    </div>
  );
};

export default RentOut;
