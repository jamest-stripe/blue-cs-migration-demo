import { NextResponse } from "next/server";

import { stripe } from "@/lib/stripe";

export async function POST() {
  try {
    const checkout = await stripe.checkout.sessions.create({
      payment_method_configuration: "pmc_1Tdh9jHgnXiWV2cwTlcAffPt",
      customer: "cus_Ucx660Pc3sKp8f",
      ui_mode: "elements",
      currency: "aud",
      mode: "setup",
    });

    return NextResponse.json({
      clientSecret: checkout.client_secret,
    });
  } catch (error) {
    console.error("Error creating setup intent", error);
    return NextResponse.json(
      { error: "Unable to create setup intent." },
      { status: 500 },
    );
  }
}
