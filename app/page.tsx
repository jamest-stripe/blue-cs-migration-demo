"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function SetupForm() {
  const stripe = useStripe();
  const elements = useElements();

  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsSubmitting(true);
    setStatus("");

    const { error } = await stripe.confirmSetup({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: "if_required",
    });

    if (error) {
      setStatus(error.message ?? "Failed to confirm setup.");
    } else {
      setStatus("Payment method saved.");
    }

    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      <button
        type="submit"
        disabled={!stripe || !elements || isSubmitting}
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

  const options = useMemo(
    () => ({
      clientSecret,
      appearance: {
        theme: "stripe" as const,
      },
    }),
    [clientSecret],
  );

  useEffect(() => {
    const createSetupIntent = async () => {
      if (!publishableKey) {
        return;
      }

      try {
        const response = await fetch("/api/setup-intent", {
          method: "POST",
        });

        if (!response.ok) {
          throw new Error("Could not create setup intent.");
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

    createSetupIntent();
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-6">
      <h1 className="mb-2 text-2xl font-semibold">Save a payment method</h1>
      <p className="mb-6 text-sm text-gray-700">
        This page uses Stripe Payment Element with a SetupIntent.
      </p>

      {error ? <p className="rounded-md bg-red-100 p-3 text-red-800">{error}</p> : null}

      {clientSecret && stripePromise ? (
        <Elements stripe={stripePromise} options={options}>
          <SetupForm />
        </Elements>
      ) : !error ? (
        <p className="text-sm text-gray-600">Loading payment form...</p>
      ) : null}
    </main>
  );
}
