// Redux ke hooks ka chhota naam. Components useDispatch/useSelector ke bajaye ye use karte hain,
// taake agar kabhi hooks badalne parein to sirf ek jagah badalna pade.

import { useDispatch, useSelector } from 'react-redux';

export const useAppDispatch = useDispatch;
export const useAppSelector = useSelector;
