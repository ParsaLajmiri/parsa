export type ProductSearchResult = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
  imageUrl: string;
};

export type ProductSearchResponse = {
  query: string;
  results: ProductSearchResult[];
};
