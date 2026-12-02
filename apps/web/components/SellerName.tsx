import Link from 'next/link';

import { EMPTY_VALUE } from '../lib/format';

type SellerNameProps = {
  id: string;
  businessName: string;
  username: string;
};

/** Business name as the link, username under it. The backend sometimes fills businessName with the username. */
export const SellerName = ({ id, businessName, username }: SellerNameProps) => {
  const name = businessName || username || EMPTY_VALUE;

  return (
    <>
      {id ? (
        <Link href={`/sellers/${id}`} className="link">
          {name}
        </Link>
      ) : (
        name
      )}
      {username && username !== name ? <div className="text-xs text-secondary">{username}</div> : null}
    </>
  );
};
