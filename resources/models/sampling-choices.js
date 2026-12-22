import {chart,control} from './stat-tools.js';
// Each point represents a choice or a printed variable. No responses or
// population sizes are assumed for the discussion questions.
function choice(desc,rows,note){
 const commands=rows.map((r,i)=>'t'+i+'=Text("'+r+'",(0,'+(-i)+'))');
 return chart(desc,[control('Select a row',1,1,rows.length)],[-2,16,-rows.length,.9],
  [...commands,'P=(-.6,1.2-@0)'],[],note,[],false);
}
export function discussion(n,s){
 const frame=(desc,who)=>chart(desc,[control('Trial coverage (%)',100,1,100)],[-.25,1.25,-.2,1.1],
  ['a=Polygon((0,0),(1,0),(1,1),(0,1))','b=Polygon((0,0),(@0/100,0),(@0/100,1),(0,1))'],
  [['Share excluded','1-@0/100']],'The outer square stands for '+who+'. Which people would be left out if coverage fell below 100%?',[],false);
 const methods=['Simple random','Systematic','Stratified','Quota','Opportunity'];
 const select=title=>choice(title,methods,'Choose a sampling method. Who might it miss?');
 if(n===6&&s.includes('dietary'))return frame('Dietary requirements','all students at the school');
 if(n===8&&s.includes('recycling centre'))return frame('Recycling centre','all residents of the city');
 if(n===8&&s.includes('pension'))return frame('Pension scheme','all mechanics at the garage');
 if(n===18&&s.includes('IQ'))return choice('Handedness and IQ',['Left-handed','Right-handed'],'Which group would be harder to recruit at random?');
 if(n===19)return choice('Non-random sampling',methods.slice(3),'Compare how people are chosen in each method.');
 if(n===21&&s.startsWith('2.'))return choice('Comparing samples',methods.slice(2,4),'How would you choose individuals within each group?');
 if(n===22&&s.includes('first 50'))return chart('Fish and chip shop',[control('People interviewed',50,1,50)],[-1,10,-1,5],
  ['S=Sequence((j-10*floor(j/10),floor(j/10)),j,0,@0-1)'],[],
  'Each point represents one of the first 50 passers-by on Friday evening. Who had no chance of being asked?',[],false);
 if(n===26||n===27&&s.includes('Type of tree')){
  const type=n===27?'Type of variable':s.startsWith('1.')?'Qualitative or quantitative?':'Continuous or discrete?';
  const vars=n===27?['Type of tree','Number of pupils','Weight of a collie dog']:s.startsWith('1.')?
   ['Height of a tree','Colour of car','Time waiting in a queue','Shoe size','Names of pupils']:
   ['Shoe size','Length of leaf','People on a bus','Weight of sugar','Time to run 100 m','Torch battery lifetime'];
  return choice(type,vars,'Move the point to each variable in turn. Which values could it take?');
 }
 if(n===28)return ['Daily batch of lightbulbs','FizzGuzz opinion survey','TV programmes by school year'].map(select);
 if(n===30)return chart('Weather stations',[control('Year',1987,1987,2015,28)],[-1,4,-1,6],
  ['a=BarChart({1,2},{5,3},0.7)','b=Text("UK",(0.8,-.7))','c=Text("International",(1.7,-.7))','d=Text(@0,(2,5))'],[],
  'The data cover May to October in each of the two years. Compare the numbers of UK and international stations.',[],false);
}
