import { NextResponse } from "next/server";

import { stripe } from "@/lib/stripe";

export async function POST() {
  try {
    const setupIntent = await stripe.setupIntents.create({
      automatic_payment_methods: { enabled: true },
      payment_method_configuration: "pmc_1Tdh9jHgnXiWV2cwTlcAffPt",
      customer: "cus_Ucx660Pc3sKp8f",
      usage: "off_session",
    });

    return NextResponse.json({
      clientSecret: setupIntent.client_secret,
    });
  } catch (error) {
    console.error("Error creating setup intent", error);
    return NextResponse.json(
      { error: "Unable to create setup intent." },
      { status: 500 },
    );
  }
}
