
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      topic = "",
      companyName = "Our Company",
      industry = "Business",
      platform = "instagram",
      tone = "engaging",
    } = body;

    // Fetch Gemini API key from .env.local
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing from environment variables");
    }

    if (apiKey) {
      try {
        const promptText = `You are an elite social media copywriter and growth marketer.

Write a high-converting, engaging social media post for "${companyName}" operating in the "${industry}" industry.

Topic/Goal: ${topic || "Promote our latest services, products, and customer value"
          }

Target Platform: ${platform}
Tone: ${tone}

Return your response strictly in valid JSON format without markdown code blocks:

{
  "caption": "Primary engaging caption with emojis, hook, body, and clear call-to-action",
  "hashtags": "#Relevant #Hashtags #For #The #Industry",
  "customCaptions": {
    "instagram": "Instagram-tailored version with visual hook and hashtags",
    "facebook": "Facebook community-friendly storytelling version with link placeholder",
    "whatsapp": "WhatsApp broadcast / status format with bullet points and direct contact CTA",
    "linkedin": "Professional LinkedIn thought-leadership format with industry insight",
    "tiktok": "Short snappy TikTok video description with relevant hashtags"
  }
}`;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 25_000);

        const geminiRes = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  parts: [{ text: promptText }],
                },
              ],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          }
        ).finally(() => clearTimeout(timeout));

        if (!geminiRes.ok) {
          const errorData = await geminiRes.json().catch(() => null);
          console.error("Gemini API Error:", errorData);
          const providerMessage =
            errorData?.error?.message ||
            `Gemini API request failed with status ${geminiRes.status}`;
          throw new Error(providerMessage);
        }

        const geminiData = await geminiRes.json();

        const rawText =
          geminiData?.candidates?.[0]?.content?.parts
            ?.map((part: { text?: string }) => part.text || "")
            .join("") || "";

        if (!rawText) {
          throw new Error("Gemini returned an empty response");
        }

        const parsed = JSON.parse(
          rawText.replace(/```json/g, "").replace(/```/g, "").trim()
        );

        return NextResponse.json({
          ...parsed,
          source: "Gemini Flash",
        });
      } catch (geminiError) {
        console.warn(
          "Gemini API call failed, using intelligent template engine:",
          geminiError
        );
      }
    }

    // High quality intelligent template engine

    const cleanTopic =
      topic.trim() ||
      `Exciting innovation and premier solutions in ${industry}`;

    const industryHashtags: Record<string, string> = {
      technology:
        "#TechInnovation #AI #CloudComputing #SaaS #FutureOfTech #DigitalTransformation",

      "real estate":
        "#LuxuryRealEstate #DreamHome #PropertyInvestment #ModernLiving #Architecture #Realtor",

      healthcare:
        "#Wellness #Healthcare #HealthyLiving #Medicine #SelfCare #DoctorTips",

      "e-commerce":
        "#OnlineShopping #ShopNow #ExclusiveDeals #TrendingNow #FastDelivery #ShopLocal",

      education:
        "#EdTech #LearningJourney #SkillsForFuture #KnowledgeIsPower #StudentLife #OnlineCourses",

      finance:
        "#WealthManagement #Investing #FinancialFreedom #SmartMoney #Fintech #Economics",

      fashion:
        "#OOTD #StyleInspo #FashionTrends #StreetWear #SustainableFashion #WardrobeGoals",

      travel:
        "#Wanderlust #TravelGram #ExploreTheWorld #VacationGoals #AdventureAwaits #TravelTips",
    };

    const tags =
      industryHashtags[industry.toLowerCase()] ||
      `#${industry.replace(/[^a-zA-Z0-9]/g, "")} #BusinessGrowth #Marketing #QualityService #CustomerSuccess`;

    let mainCaption = "";

    if (tone === "promotional") {
      mainCaption = `🚀 Ready to elevate your results with ${companyName}?

${cleanTopic} is officially here! We've crafted solutions designed specifically to help you save time, maximize efficiency, and achieve higher standards.

✨ Exclusive offer available this week only.
👉 Tap the link in our bio or drop a message to claim your priority consultation!`;
    } else if (tone === "story") {
      mainCaption = `💡 Behind every milestone at ${companyName} is a passion to solve real problems.

When we looked at ${industry.toLowerCase()}, we noticed what was missing: ${cleanTopic}. That's why our dedicated team set out to create an experience that truly delivers value.

👇 Have you experienced this challenge? Tell us your thoughts in the comments below!`;
    } else {
      mainCaption = `✨ Big updates from the ${companyName} team!

We are proud to share our latest focus: ${cleanTopic}.

Whether you're looking to scale your business or streamline your everyday workflow, our ${industry.toLowerCase()} expertise is here for you.

💬 Send us a message today to learn how we can collaborate!`;
    }

    const platformCaptions = {
      instagram: `${mainCaption}

.
.
${tags}`,

      facebook: `📢 Announcement from ${companyName}!

${cleanTopic}.

Learn more and get in touch with our team directly:

https://${companyName
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")}.com

${tags}`,

      whatsapp: `🌟 Update from ${companyName}

${cleanTopic}

✅ Premium Quality & Fast Turnaround
✅ Dedicated Support

📲 Reply directly to this message to chat with our representative today!`,

      linkedin: `Proud to share our latest strategic milestone at ${companyName}.

As the ${industry} landscape evolves, focusing on ${cleanTopic} is essential for forward-thinking organizations.

How is your organization navigating this shift? Let's connect in the comments.`,

      tiktok: `Watch till the end! 👀 ${cleanTopic} with ${companyName}! Drop your questions below 🔥 ${tags.slice(0, 50)}`,
    };

    return NextResponse.json({
      caption: mainCaption,
      hashtags: tags,
      customCaptions: platformCaptions,
      source: "SmartMarketingEngine",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
