export interface SoftwareOption {
  name: string;
  url: string;
  why: string;
  crew: Record<string, number>;
  need: Record<string, number>;
  trade: Record<string, number>;
}

export const SOFTWARE: SoftwareOption[] = [
  {
    name: "Housecall Pro",
    url: "https://www.housecallpro.com/",
    why: "Field-service platform for home-service businesses covering scheduling, dispatch, estimates, invoicing and payments.",
    crew: { solo: 2, small: 3, mid: 2, large: 1 },
    need: { schedule: 3, invoice: 3, allinone: 2, mobile: 2 },
    trade: {},
  },
  {
    name: "Jobber",
    url: "https://www.getjobber.com/",
    why: "Operations software for home and commercial service businesses: quoting, scheduling, invoicing and client management.",
    crew: { solo: 3, small: 3, mid: 2, large: 1 },
    need: { schedule: 2, invoice: 3, allinone: 1, mobile: 3 },
    trade: {},
  },
  {
    name: "ServiceTitan",
    url: "https://www.servicetitan.com/",
    why: "End-to-end software built for larger residential and commercial trade contractors, with dispatch, reporting and marketing tools.",
    crew: { solo: 0, small: 1, mid: 3, large: 4 },
    need: { schedule: 2, invoice: 1, allinone: 4, mobile: 1 },
    trade: { hvac: 1, plumbing: 1, electrical: 1 },
  },
  {
    name: "Workiz",
    url: "https://www.workiz.com/",
    why: "Field-service management for service businesses with scheduling, dispatch, invoicing and built-in phone tools.",
    crew: { solo: 2, small: 3, mid: 2, large: 1 },
    need: { schedule: 3, invoice: 2, allinone: 2, mobile: 2 },
    trade: {},
  },
];
