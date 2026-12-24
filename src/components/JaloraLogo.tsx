import React from 'react';

interface JaloraLogoProps {
  variant?: 'full' | 'mark' | 'icon';
  className?: string;
}

export const JaloraLogo: React.FC<JaloraLogoProps> = ({
  variant = 'full',
  className = '',
}) => {
  if (variant === 'mark' || variant === 'icon') {
    return (
      <>
        <img
          src="/jalora-mark-light.png"
          alt="JALORA"
          className={`block dark:hidden object-contain ${className}`}
        />
        <img
          src="/jalora-mark-dark.png"
          alt="JALORA"
          className={`hidden dark:block object-contain ${className}`}
        />
      </>
    );
  }

  return (
    <>
      <img
        src="/jalora-logo-light.png"
        alt="JALORA — Every Drop, Smarter Delivery"
        className={`block dark:hidden object-contain ${className}`}
      />
      <img
        src="/jalora-logo-dark.png"
        alt="JALORA — Every Drop, Smarter Delivery"
        className={`hidden dark:block object-contain ${className}`}
      />
    </>
  );
};
