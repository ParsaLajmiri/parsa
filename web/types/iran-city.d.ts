declare module "iran-city" {
  export type IranProvince = {
    id: number;
    name: string;
    slug: string;
  };

  export type IranCity = {
    id: number;
    name: string;
    slug: string;
    province_id: number;
  };

  export function allProvinces(): IranProvince[];
  export function allCities(): IranCity[];
  export function citiesOfProvince(provinceId: number): IranCity[];
}
