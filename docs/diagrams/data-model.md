# Data model

```mermaid
erDiagram
  BUSINESS ||--o{ BUSINESS_MEMBER : has
  USER ||--o{ BUSINESS_MEMBER : joins
  BUSINESS ||--o{ PRODUCT_CATEGORY : owns
  BUSINESS ||--o{ UNIT_OF_MEASURE : defines
  BUSINESS ||--o{ PRODUCT : owns
  PRODUCT_CATEGORY ||--o{ PRODUCT : groups
  UNIT_OF_MEASURE ||--o{ PRODUCT : measures
  PRODUCT ||--o{ INVENTORY_MOVEMENT : records
  PRODUCT ||--o{ INVENTORY_ALERT : triggers
  BUSINESS ||--o{ AUDIT_LOG : captures
  USER ||--o{ INVENTORY_MOVEMENT : performs
```
