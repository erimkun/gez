import React from 'react';

interface Props {
  subcategories: string[];
  onSelect?: (sub: string) => void;
}

const SubCategoryPanel: React.FC<Props> = ({ subcategories, onSelect }) => {
  return (
    <div style={{ padding: 8 }}>
      <h4>Subcategories</h4>
      <ul>
        {subcategories.map((s) => (
          <li key={s} onClick={() => onSelect?.(s)} style={{ cursor: 'pointer' }}>
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SubCategoryPanel;
