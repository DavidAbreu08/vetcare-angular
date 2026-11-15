import { User } from '../../users/models/user.model';
export interface Animal {
  id: string;
  owner?: User;
  name: string;
  type: string;
  age: number;
  color: string;
  breed: string;
  weight: number;
  height: number;
  description?: string;
  gender: string;
  image?: string;
  confirmed: boolean;
}
export interface CreateAnimalRequest {
  ownerId: string;
  name: string;
  type: string;
  age: number;
  color: string;
  breed: string;
  weight: number;
  height: number;
  gender: string;
  image: string;
  description?: string;
}
export type UpdateAnimalRequest = Partial<CreateAnimalRequest>;
