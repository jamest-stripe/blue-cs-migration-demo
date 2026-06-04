"use client";

import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  CheckoutElementsProvider,
  CurrencySelectorElement,
  PaymentElement,
  useCheckoutElements,
} from "@stripe/react-stripe-js/checkout";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function SetupForm() {
  const checkoutState = useCheckoutElements();
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (checkoutState.type === "loading") {
      return;
    }

    if (checkoutState.type === "error") {
      setStatus(checkoutState.error.message);
      return;
    }

    const { checkout } = checkoutState;
    setIsSubmitting(true);
    setStatus("");

    try {
      const result = await checkout.confirm({
        redirect: "if_required",
        returnUrl: window.location.href,
      });

      if (result.type === "error") {
        setStatus(result.error.message ?? "Failed to confirm setup.");
        return;
      }

      if (result.session.status.type === "complete") {
        setStatus("Payment method saved.");
      } else {
        setStatus(`Session status: ${result.session.status.type}`);
      }
    } catch (error) {
      if (error instanceof Error) {
        setStatus(error.message);
      } else {
        setStatus("Unexpected error confirming checkout.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CurrencySelectorElement />
      <PaymentElement />
      <button
        type="submit"
        disabled={checkoutState.type !== "success" || isSubmitting}
        className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-500"
      >
        {isSubmitting ? "Saving..." : "Save payment method"}
      </button>
      {status ? <p className="text-sm text-gray-700">{status}</p> : null}
    </form>
  );
}
export default function Home() {
  const [clientSecret, setClientSecret] = useState("");
  const [error, setError] = useState(
    publishableKey ? "" : "Missing NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.",
  );

  useEffect(() => {
    const createCheckoutSession = async () => {
      if (!publishableKey) {
        return;
      }

      try {
        const response = await fetch("/api/checkout-session", {
          method: "POST",
        });

        if (!response.ok) {
          throw new Error("Could not create checkout session.");
        }

        const data: { clientSecret?: string } = await response.json();

        if (!data.clientSecret) {
          throw new Error("Missing client secret.");
        }

        setClientSecret(data.clientSecret);
      } catch (intentError) {
        if (intentError instanceof Error) {
          setError(intentError.message);
          return;
        }
        setError("Unknown error creating setup intent.");
      }
    };

    void createCheckoutSession();
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-6">
      <h1 className="mb-2 text-2xl font-semibold">Save a payment method</h1>
      <p className="mb-6 text-sm text-gray-700">
        This page uses Stripe Payment Element with a Checkout Session.
      </p>

      {error ? (
        <p className="rounded-md bg-red-100 p-3 text-red-800">{error}</p>
      ) : null}

      {clientSecret && stripePromise ? (
        <CheckoutElementsProvider
          stripe={stripePromise}
          options={{ clientSecret, adaptivePricing: { allowed: true } }}
        >
          <SetupForm />
        </CheckoutElementsProvider>
      ) : !error ? (
        <p className="text-sm text-gray-600">Loading payment form...</p>
      ) : null}
    </main>
  );
}
