export const resultFormat='wmf-workbench-result/1';
export class WorkbenchError extends Error{
  constructor(code,message){super(message);this.code=code;}
}
