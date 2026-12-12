export const pythonDatasets = {
  'sales.csv': 'order_id,order_date,product_id,region_id,units\n101,2026-09-02,P01,R03,2\n102,2026-09-05,P03,R01,1\n103,2026-09-13,P02,R02,3\n104,2026-10-05,P01,R02,4\n105,2026-10-08,P03,R01,2\n106,2026-10-15,P02,R03,1\n',
  'products.csv': 'product_id,product_name,category,unit_price_idr\nP01,Desk lamp,Home,225000\nP02,Notebook,Stationery,35000\nP03,Travel mug,Home,88000\n',
  'regions.csv': 'region_id,region\nR01,Jakarta\nR02,Bandung\nR03,Surabaya\n',
  'targets.csv': 'month,region_id,revenue_target_idr\n2026-09,R01,160000\n2026-09,R02,125000\n2026-09,R03,410000\n2026-10,R01,180000\n2026-10,R02,870000\n2026-10,R03,60000\n',
};

export const storytellingWorkbook = {
  'practice-slides.md': '# Present a five-minute data story\n\n## Slide 1 · Set the context\nName your audience and the decision it needs to make.\n\n## Slide 2 · Show one chart\nState the takeaway in the chart title. Label one detail that supports it.\n\n## Slide 3 · Recommend an action\nSay what the audience should do next and what evidence would change your mind.\n',
  'story-template.csv': 'audience,decision,key_message,chart,evidence,next_action\nExample team,Choose a priority,Wait times rose in October,Line chart,Median wait by week,Review staff schedules\n',
};
