export interface WhateverItem {
  id: number;
  title: string;
  body: string;
  created_at: string;
}

const INITIAL_WHATEVER_ITEMS: WhateverItem[] = [
  {
    id: 1,
    title: 'What Am I Good At?',
    body: 'What am I good at? What is my talent? What makes me stand out? These are the questions we ask ourselves over and over again and somehow can not seem to come up with the perfect answer. This is because we are blinded, we are blinded by our own bias on who we are and what we should be. But discovering the answers to these questions is crucial in branding yourself. You need to know what your strengths are in order to build upon them and make them better',
    created_at: '2013-07-26T16:17:50.237148Z',
  },
  {
    id: 2,
    title: 'Charting Best Practices: Proper Data Visualization',
    body: 'Charting data and determining business progress is an important part of measuring success. From recording financial statistics to webpage visitor tracking, finding the best practices for charting your data is vastly important for your company’s success. Here is a look at five charting best practices for optimal data visualization and analysis.',
    created_at: '2013-07-26T16:18:01.139985Z',
  },
  {
    id: 3,
    title: 'Understand Your Support System Better With Sentiment Analysis',
    body: 'There’s more to evaluating success than monitoring your bottom line. While analyzing your support system on a macro level helps to ensure your costs are going down and earnings are rising, taking a micro approach to your business gives you a thorough appreciation of your business’ performance. Sentiment analysis helps you to clearly see whether your business practices are leading to higher customer satisfaction, or if you’re on the verge of running clients away.',
    created_at: '2013-07-26T16:18:13.723707Z',
  },
  {
    id: 4,
    title: 'test',
    body: 'test',
    created_at: '2013-07-31T16:00:05.572271Z',
  },
  {
    id: 5,
    title: 'test',
    body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse rutrum metus fermentum consectetur rhoncus. Pellentesque sit amet nibh quam. Ut nec justo neque. Fusce sodales mollis justo a tincidunt. Pellentesque mattis nec odio eget elementum. Vivamus id venenatis diam. Donec faucibus diam lacus, sit amet fringilla augue ultrices vitae. Suspendisse lacinia vehicula luctus. Proin et accumsan nisi. Nunc semper quam nec risus blandit, in viverra lacus ultricies. Proin non dapibus lectus. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Quisque dui ante, sollicitudin ac augue ornare, pellentesque feugiat eros. Ut aliquet id neque sed gravida.',
    created_at: '2013-07-31T16:01:03.126845Z',
  },
  {
    id: 6,
    title: 'test',
    body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse rutrum metus fermentum consectetur rhoncus. Pellentesque sit amet nibh quam. Ut nec justo neque. Fusce sodales mollis justo a tincidunt. Pellentesque mattis nec odio eget elementum. Vivamus id venenatis diam. Donec faucibus diam lacus, sit amet fringilla augue ultrices vitae. Suspendisse lacinia vehicula luctus. Proin et accumsan nisi. Nunc semper quam nec risus blandit, in viverra lacus ultricies. Proin non dapibus lectus. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Quisque dui ante, sollicitudin ac augue ornare, pellentesque feugiat eros. Ut aliquet id neque sed gravida.',
    created_at: '2013-07-31T18:06:46.724164Z',
  },
  {
    id: 7,
    title: 'test',
    body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse rutrum metus fermentum consectetur rhoncus. Pellentesque sit amet nibh quam. Ut nec justo neque. Fusce sodales mollis justo a tincidunt. Pellentesque mattis nec odio eget elementum. Vivamus id venenatis diam. Donec faucibus diam lacus, sit amet fringilla augue ultrices vitae. Suspendisse lacinia vehicula luctus. Proin et accumsan nisi. Nunc semper quam nec risus blandit, in viverra lacus ultricies. Proin non dapibus lectus. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Quisque dui ante, sollicitudin ac augue ornare, pellentesque feugiat eros. Ut aliquet id neque sed gravida.',
    created_at: '2013-07-31T18:07:33.327099Z',
  },
  {
    id: 8,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T18:11:39.009513Z',
  },
  {
    id: 9,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T18:28:43.248865Z',
  },
  {
    id: 10,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T18:31:26.786614Z',
  },
  {
    id: 11,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T19:06:17.732590Z',
  },
  {
    id: 12,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T19:09:19.010805Z',
  },
  {
    id: 13,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T19:51:39.152632Z',
  },
  {
    id: 14,
    title: 'test title',
    body: 'test body',
    created_at: '2013-07-31T19:52:25.809258Z',
  },
  {
    id: 15,
    title: 'just a test before i deploy',
    body: 'yes sir',
    created_at: '2013-08-05T13:18:14.405227Z',
  },
  {
    id: 16,
    title: 'test title',
    body: 'test body',
    created_at: '2013-08-05T13:28:32.845150Z',
  },
  {
    id: 17,
    title: 'test title',
    body: 'test body',
    created_at: '2013-08-05T13:32:19.304032Z',
  },
];

interface WhateverStoreState {
  items: WhateverItem[];
  nextId: number;
}

const globalForStore = globalThis as unknown as {
  __whateverStore?: WhateverStoreState;
};

function getStore(): WhateverStoreState {
  if (!globalForStore.__whateverStore) {
    globalForStore.__whateverStore = {
      items: INITIAL_WHATEVER_ITEMS.map((item) => ({ ...item })),
      nextId: INITIAL_WHATEVER_ITEMS.length + 1,
    };
  }
  return globalForStore.__whateverStore;
}

export function listWhatever(): WhateverItem[] {
  return [...getStore().items];
}

export function getWhateverById(id: number): WhateverItem | undefined {
  return getStore().items.find((item) => item.id === id);
}

export function createWhatever(title: string, body: string): WhateverItem {
  const store = getStore();
  const item: WhateverItem = {
    id: store.nextId++,
    title,
    body,
    created_at: new Date().toISOString(),
  };
  store.items.push(item);
  return item;
}
