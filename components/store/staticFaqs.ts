export interface StaticFaq {
  category: string;
  question: string;
  answer: string;
}

/** Shown on /faqs when the CMS has no published FAQs yet. */
export const STATIC_FAQS: StaticFaq[] = [
  {
    category: "Products",
    question: "Are your perfumes original and authentic?",
    answer:
      "Yes, all products available at SCENTORA are 100% authentic and carefully sourced from trusted suppliers and brands.",
  },
  {
    category: "Products",
    question: "Do you sell Arabic and international perfumes?",
    answer:
      "Absolutely. We offer a wide range of fragrances including Arabic oud, oriental perfumes, and popular international perfume brands.",
  },
  {
    category: "About Scentora",
    question: "How long has SCENTORA been in business?",
    answer:
      "SCENTORA has been serving perfume lovers since 2000, with over two decades of experience in the fragrance industry.",
  },
  {
    category: "Orders & delivery",
    question: "Do you deliver across Kuwait?",
    answer:
      "Yes, we provide delivery services across Kuwait to ensure your favorite fragrances reach you safely and quickly.",
  },
  {
    category: "Orders & delivery",
    question: "How can I place an order?",
    answer:
      "You can easily place an order through our website by selecting your desired products, adding them to your cart, and proceeding to checkout.",
  },
  {
    category: "Payments",
    question: "What payment methods do you accept?",
    answer:
      "We accept secure online payment methods including debit cards, credit cards, and other available payment options shown during checkout.",
  },
  {
    category: "Returns",
    question: "Can I return or exchange a perfume?",
    answer:
      "Eligible returns and exchanges must be requested within 15 days of delivery. After 15 days, the return option will no longer be available for that order.",
  },
  {
    category: "Products",
    question: "How can I choose the right perfume?",
    answer:
      "Our collection includes detailed product descriptions and fragrance notes to help you choose the perfect scent based on your preference.",
  },
  {
    category: "Orders & delivery",
    question: "Do you offer gift packaging?",
    answer:
      "Yes, selected products may include gift packaging options, making them perfect for special occasions and gifts.",
  },
  {
    category: "About Scentora",
    question: "How can I contact SCENTORA customer support?",
    answer:
      "You can contact our support team through our website contact page, email, or available social media channels for any assistance.",
  },
  {
    category: "Payments",
    question: "Do you offer discounts or special promotions?",
    answer:
      "Yes, we regularly offer seasonal promotions, exclusive deals, and special discounts for our customers.",
  },
  {
    category: "About Scentora",
    question: "Why should I choose SCENTORA?",
    answer:
      "With over 20 years of experience, premium quality products, and a passion for fragrances, SCENTORA is committed to delivering a trusted and luxurious perfume shopping experience.",
  },
];
