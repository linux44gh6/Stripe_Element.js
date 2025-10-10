"use client";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import ChatPage from "./chat";

const stripePromise = loadStripe(
  "pk_live_51RtTHyJqkWSg0aUWXeaGayWVuHZ1xFDvu0bhAqCbOpuhY7mTbFDTdMSgzYf6MnLcAWgxnzkwSBFEqMX3vR0uXUp800dXxPBGoK"
);

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();

  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("HOT_MESS");
  const [billingInterval, setBillingInterval] = useState("MONTHLY");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setMessage("");

    // ✅ 1. Get card details
    const cardElement = elements.getElement(CardElement);

    if (!cardElement) {
      setMessage("Card element not found");
      setLoading(false);
      return;
    }

    // ✅ 2. Create PaymentMethod
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: "card",
      card: cardElement,
      billing_details: { email },
    });

    if (error) {
      setMessage(error.message || "Payment method creation failed");
      setLoading(false);
      return;
    }
    console.log(paymentMethod)
    console.log("✅ PaymentMethod created:", paymentMethod.id);

    // ✅ 3. Send to backend
    const payload = {
      planInfo: { plan, billingInterval,subscriptionId:"cmewfhlds0000w21cgvcyn3zm" },
      customerEmail: email,
      paymentMethodId: paymentMethod.id,
      userId: "cmetsu9gl0000w2uc0lohvfjn", // example user id
    };

    try {
      const res = await fetch("http://localhost:5000/api/stripe/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log("Server response:", data);

      if (res.ok) {
        setMessage("✅ Subscription created successfully!");
      } else {
        setMessage(data.error || "Failed to create subscription");
      }
    } catch (err) {
      setMessage("Network error: " + (err as Error).message);
    }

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
        <option value="HOT_MESS">Hot Mess</option>
        <option value="PRO">Pro</option>
      </select>

      {/* Billing Interval */}
      <select
        value={billingInterval}
        onChange={(e) => setBillingInterval(e.target.value)}
        className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none transition"
      >
        <option value="MONTHLY">Monthly</option>
        <option value="YEARLY">Yearly</option>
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

      {message && (
        <p className="text-center text-sm text-gray-700 mt-2">{message}</p>
      )}
    </form>
  );
}

export default function PaymentPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      {/* <Elements stripe={stripePromise}>
        <CheckoutForm />
      </Elements> */}
      <ChatPage></ChatPage>
    </div>
  );
}
