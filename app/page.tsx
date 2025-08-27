'use client';
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

const stripePromise = loadStripe("pk_test_51RpBlQCiM0crZsfwf1V3mo7g2bmeOeUIQADFvWRXiJbY7DZJxaa6Dnxfn8Juale8kHhdQvfVTuPjoP7bhYkATx0l00SMezmRlS");

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();

  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("basic");
  const [billingInterval, setBillingInterval] = useState("month");
  const [loading, setLoading] = useState(false);

  const userId = "de214705-bbc6-44e1-9016-45d38f81fbfc";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);

    const cardElement = elements.getElement(CardElement);
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: "card",
      card: cardElement!,
      billing_details: { email },
    });

    if (error) {
      console.error(error.message);
      setLoading(false);
      return;
    }

    const payload = {
      planInfo: { plan:"HOT_MESS", billingInterval:"MONTHLY" },
      customerEmail: email,
      paymentMethodId: paymentMethod.id,
      userId:"cmei5814h0002w2s07mjxuo5m",
    };

    const res = await fetch("http://localhost:5000/api/stripe/create-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    console.log("Server response:", data);
    setLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-md mx-auto bg-white shadow-lg rounded-xl p-6 space-y-6 border border-gray-200"
    >
      <h2 className="text-2xl font-bold text-gray-800 text-center">
        Subscribe to a Plan
      </h2>

      {/* Email */}
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none transition"
        required
      />

      {/* Plan */}
      <select
        value={plan}
        onChange={(e) => setPlan(e.target.value)}
        className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none transition"
      >
        <option value="basic">Basic</option>
        <option value="pro">Pro</option>
      </select>

      {/* Billing Interval */}
      <select
        value={billingInterval}
        onChange={(e) => setBillingInterval(e.target.value)}
        className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none transition"
      >
        <option value="month">Monthly</option>
        <option value="year">Yearly</option>
      </select>

      {/* Stripe Card Input */}
      <div className="border border-gray-300 p-4 rounded-lg shadow-inner bg-gray-50">
        <CardElement options={{ hidePostalCode: true }} />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
      >
        {loading ? "Processing..." : "Subscribe"}
      </button>
    </form>
  );
}

export default function PaymentPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Elements stripe={stripePromise}>
        <CheckoutForm />
      </Elements>
    </div>
  );
}
